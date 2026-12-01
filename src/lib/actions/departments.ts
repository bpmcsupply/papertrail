"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin, logActivity } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { departmentSchema } from "@/lib/validators";
import type { ActionResult } from "@/lib/types";
import { z } from "zod";

const idSchema = z.string().uuid();
const fail = (error: string): ActionResult => ({ ok: false, error });
const dbError = (m: string) => (m.includes("duplicate") ? "A department with that name or code already exists." : m);

export async function saveDepartment(id: string | null, formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = departmentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const v = { ...parsed.data, description: parsed.data.description || null };
  const sb = await createClient(); // user-scoped client: RLS enforces admin-only writes
  const res = id
    ? await sb.from("departments").update(v).eq("id", idSchema.parse(id)).select("id").single()
    : await sb.from("departments").insert(v).select("id").single();
  if (res.error) return fail(dbError(res.error.message));
  await logActivity(admin.id, id ? "department.updated" : "department.created", "department", res.data.id, { name: v.name });
  revalidatePath("/admin/departments");
  return { ok: true };
}

export async function setDepartmentActive(id: string, active: boolean): Promise<ActionResult> {
  const admin = await requireAdmin();
  const sb = await createClient();
  const { error } = await sb.from("departments").update({ is_active: active }).eq("id", idSchema.parse(id));
  if (error) return fail(error.message);
  await logActivity(admin.id, active ? "department.activated" : "department.deactivated", "department", id);
  revalidatePath("/admin/departments");
  return { ok: true };
}

export async function deleteDepartment(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  idSchema.parse(id);
  const sb = await createClient();
  const [u, d] = await Promise.all([
    sb.from("profiles").select("*", { count: "exact", head: true }).eq("department_id", id),
    sb.from("documents").select("*", { count: "exact", head: true }).eq("assigned_department_id", id),
  ]);
  if ((u.count ?? 0) + (d.count ?? 0) > 0) return fail("This department is in use by users or documents. Deactivate it instead.");
  const { error } = await sb.from("departments").delete().eq("id", id);
  if (error) return fail(error.message);
  await logActivity(admin.id, "department.deleted", "department", id);
  revalidatePath("/admin/departments");
  return { ok: true };
}
