"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin, requireUser, logActivity } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { documentSchema, routeSchema } from "@/lib/validators";
import type { ActionResult } from "@/lib/types";

const idSchema = z.string().uuid();
const fail = (error: string) => ({ ok: false, error }) as const;
const nn = (v?: string) => (v ? v : null);
const refresh = () => { revalidatePath("/admin", "layout"); revalidatePath("/", "layout"); };

async function checkAssignee(dept: string | null, userId: string | null): Promise<string | null> {
  if (!userId) return null;
  const { data } = await createAdminClient().from("profiles").select("department_id,is_active").eq("id", userId).maybeSingle();
  if (!data?.is_active) return "Selected personnel is not available.";
  if (dept && data.department_id !== dept) return "Selected personnel does not belong to the chosen department.";
  return null;
}
function clean(v: z.infer<typeof documentSchema>) {
  return { ...v, reference_number: nn(v.reference_number), receiving_office: nn(v.receiving_office), description: nn(v.description),
    remarks: nn(v.remarks), assigned_department_id: nn(v.assigned_department_id), assigned_to: nn(v.assigned_to) };
}

export async function createDocument(formData: FormData): Promise<ActionResult<{ tracking_number: string }>> {
  await requireAdmin();
  const parsed = documentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const v = clean(parsed.data);
  const bad = await checkAssignee(v.assigned_department_id, v.assigned_to);
  if (bad) return fail(bad);
  const sb = await createClient(); // RLS: admin only. Tracking no., first tracking log, notification & audit log come from DB triggers.
  const { data, error } = await sb.from("documents").insert(v).select("tracking_number").single();
  if (error) return fail(error.message);
  refresh();
  return { ok: true, tracking_number: data.tracking_number };
}

export async function updateDocument(id: string, formData: FormData): Promise<ActionResult> {
  await requireAdmin();
  idSchema.parse(id);
  const parsed = documentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const v = clean(parsed.data);
  const bad = await checkAssignee(v.assigned_department_id, v.assigned_to);
  if (bad) return fail(bad);
  const sb = await createClient();
  const { data, error } = await sb.from("documents").update(v).eq("id", id).select("id");
  if (error) return fail(error.message);
  if (!data?.length) return fail("Document not found.");
  refresh();
  return { ok: true };
}

export async function deleteDocument(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  idSchema.parse(id);
  const sb = await createClient();
  const { data, error } = await sb.from("documents").delete().eq("id", id).select("id"); // audit row written by DB trigger
  if (error) return fail(error.message);
  if (!data?.length) return fail("Document not found.");
  await logActivity(admin.id, "document.delete_confirmed", "document", id);
  refresh();
  return { ok: true };
}

/** Status update / forward / reassign. Allowed for admins and for users who can see the document (enforced by RLS). */
export async function routeDocument(id: string, formData: FormData): Promise<ActionResult<{ leftAccess: boolean }>> {
  const me = await requireUser();
  idSchema.parse(id);
  const parsed = routeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const v = parsed.data;
  const dept = nn(v.assigned_department_id), person = nn(v.assigned_to);
  const sb = await createClient();
  const { data: cur } = await sb.from("documents").select("status,assigned_department_id,assigned_to").eq("id", id).maybeSingle();
  if (!cur) return fail("Document not found or you are not authorized to update it.");
  if (cur.status === v.status && cur.assigned_department_id === dept && cur.assigned_to === person) return fail("Nothing changed: change the status, department or personnel to record a movement.");
  const bad = await checkAssignee(dept, person);
  if (bad) return fail(bad);
  const { data, error } = await sb.from("documents").update({ status: v.status, assigned_department_id: dept, assigned_to: person, remarks: nn(v.remarks) }).eq("id", id).select("id");
  if (error) return fail(error.message);
  if (!data?.length) return fail("You are not authorized to update this document.");
  refresh();
  const leftAccess = me.role !== "admin" && person !== me.id && !(dept && dept === me.department_id);
  return { ok: true, leftAccess };
}
