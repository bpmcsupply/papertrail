import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth";
import type { Department, Profile } from "@/lib/types";
import { UsersClient } from "./users-client";

export default async function UsersPage() {
  const me = await requireAdmin();
  const sb = await createClient();
  const [u, d] = await Promise.all([
    sb.from("profiles").select("*, department:departments(id,name,code)").order("full_name"),
    sb.from("departments").select("*").eq("is_active", true).order("name"),
  ]);
  return <UsersClient meId={me.id} users={(u.data ?? []) as Profile[]} departments={(d.data ?? []) as Department[]} />;
}
