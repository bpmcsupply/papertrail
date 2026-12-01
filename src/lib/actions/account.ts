"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUser, logActivity } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { passwordSchema } from "@/lib/validators";
import type { ActionResult } from "@/lib/types";

const fail = (error: string) => ({ ok: false, error }) as const;

export async function updateOwnName(formData: FormData): Promise<ActionResult> {
  const me = await requireUser();
  const name = z.string().trim().min(2, "Full name is required").max(120).safeParse(formData.get("full_name"));
  if (!name.success) return fail(name.error.issues[0].message);
  const sb = await createClient(); // RLS + guard trigger: users may change only their own non-protected fields
  const { data, error } = await sb.from("profiles").update({ full_name: name.data }).eq("id", me.id).select("id");
  if (error || !data?.length) return fail(error?.message ?? "Could not update profile.");
  await logActivity(me.id, "profile.updated", "profile", me.id);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function changePassword(current: string, next: string): Promise<ActionResult> {
  const me = await requireUser();
  const pw = passwordSchema.safeParse(next);
  if (!pw.success) return fail(pw.error.issues[0].message);
  if (current === next) return fail("New password must differ from the current password.");
  const sb = await createClient();
  const { error: e1 } = await sb.auth.signInWithPassword({ email: me.email, password: current }); // verify current password
  if (e1) return fail("Current password is incorrect.");
  const { error } = await sb.auth.updateUser({ password: pw.data });
  if (error) return fail(error.message);
  await logActivity(me.id, "auth.password_changed", "profile", me.id);
  return { ok: true };
}

export async function markNotificationRead(id: string): Promise<ActionResult> {
  const me = await requireUser();
  const sb = await createClient();
  const { error } = await sb.from("notifications").update({ is_read: true }).eq("id", z.string().uuid().parse(id)).eq("user_id", me.id);
  if (error) return fail(error.message);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const me = await requireUser();
  const sb = await createClient();
  const { error } = await sb.from("notifications").update({ is_read: true }).eq("user_id", me.id).eq("is_read", false);
  if (error) return fail(error.message);
  revalidatePath("/", "layout");
  return { ok: true };
}
