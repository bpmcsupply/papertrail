import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/types";

export const getProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles")
    .select("*, department:departments(id,name,code)").eq("id", user.id).single();
  return data && data.is_active ? (data as Profile) : null;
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
