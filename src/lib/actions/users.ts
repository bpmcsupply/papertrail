"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin, logActivity } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { passwordSchema, userCreateSchema, userUpdateSchema } from "@/lib/validators";
import type { ActionResult } from "@/lib/types";

const idSchema = z.string().uuid();
const fail = (error: string): ActionResult => ({ ok: false, error });
const BAN = "876000h"; // ~100 years: blocks sign-in at the Auth layer

export async function createUser(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = userCreateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const v = parsed.data; const db = createAdminClient();
  if (v.username) {
    const { data } = await db.from("profiles").select("id").eq("username", v.username).maybeSingle();
    if (data) return fail("Username is already in use.");
  }
  const { data, error } = await db.auth.admin.createUser({
    email: v.email, password: v.password, email_confirm: true,
    user_metadata: { full_name: v.full_name, username: v.username || null },
  });
  if (error || !data.user) return fail(error?.message ?? "Could not create the account.");
  // DB trigger created the profile as 'user'; promote/assign here (service role, admin verified above).
  const { error: pe } = await db.from("profiles").update({
    full_name: v.full_name, username: v.username || null, role: v.role, department_id: v.department_id || null,
  }).eq("id", data.user.id);
  if (pe) { await db.auth.admin.deleteUser(data.user.id); return fail(pe.message); }
  await logActivity(admin.id, "user.created", "profile", data.user.id, { email: v.email, role: v.role });
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function updateUser(id: string, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  idSchema.parse(id);
  const parsed = userUpdateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const v = parsed.data; const db = createAdminClient();
  if (id === admin.id && v.role !== "admin") return fail("You cannot remove your own administrator role.");
  if (v.username) {
    const { data } = await db.from("profiles").select("id").eq("username", v.username).neq("id", id).maybeSingle();
    if (data) return fail("Username is already in use.");
  }
  const { error: ae } = await db.auth.admin.updateUserById(id, { email: v.email, email_confirm: true });
  if (ae) return fail(ae.message);
  const { error } = await db.from("profiles").update({
    full_name: v.full_name, email: v.email, username: v.username || null, role: v.role, department_id: v.department_id || null,
  }).eq("id", id);
  if (error) return fail(error.message);
  await logActivity(admin.id, "user.updated", "profile", id, { role: v.role });
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function setUserActive(id: string, active: boolean): Promise<ActionResult> {
  const admin = await requireAdmin();
  idSchema.parse(id);
  if (id === admin.id) return fail("You cannot deactivate your own account.");
  const db = createAdminClient();
  const { error: ae } = await db.auth.admin.updateUserById(id, { ban_duration: active ? "none" : BAN });
  if (ae) return fail(ae.message);
  const { error } = await db.from("profiles").update({ is_active: active }).eq("id", id);
  if (error) return fail(error.message);
  await logActivity(admin.id, active ? "user.activated" : "user.deactivated", "profile", id);
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function resetUserPassword(id: string, password: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  idSchema.parse(id);
  const p = passwordSchema.safeParse(password);
  if (!p.success) return fail(p.error.issues[0].message);
  const { error } = await createAdminClient().auth.admin.updateUserById(id, { password: p.data });
  if (error) return fail(error.message);
  await logActivity(admin.id, "user.password_reset", "profile", id);
  return { ok: true };
}
