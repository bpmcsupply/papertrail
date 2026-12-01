import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/types";
import { loadProfile } from "@/lib/profile";

export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const res = await loadProfile(supabase, user.id, "getProfile");
  if (res.status !== "ok" || !res.profile.is_active) return null;
  let department: Profile["department"] = null;
  if (res.profile.department_id) {
    const { data } = await supabase.from("departments").select("id,name,code").eq("id", res.profile.department_id).maybeSingle();
    department = data;
  }
  return { ...res.profile, department };
});
export async function requireUser() {
  const p = await getProfile();
  if (!p) redirect("/login");
  return p;
}
export async function requireAdmin() {
  const p = await requireUser();
  if (p.role !== "admin") redirect("/dashboard");
  return p;
}
export async function logActivity(userId: string | null, action: string, entityType: string, entityId: string | null, details?: object) {
  await createAdminClient().from("activity_logs")
    .insert({ user_id: userId, action, entity_type: entityType, entity_id: entityId, details: details ?? null });
}
