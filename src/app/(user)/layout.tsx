import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/lib/actions/auth";
import { USER_NAV } from "@/lib/nav";

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const p = await requireUser();
  const sb = await createClient();
  const { count } = await sb.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", p.id).eq("is_read", false);
  return <AppShell nav={USER_NAV} name={p.full_name} roleLabel={p.department?.name ?? "No department"} logoutAction={logout} badges={{ "/notifications": count ?? 0 }}>{children}</AppShell>;
}
