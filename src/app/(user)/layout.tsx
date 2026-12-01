import { AppShell } from "@/components/layout/app-shell";
import { requireUser } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";
import { USER_NAV } from "@/lib/nav";

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  const p = await requireUser();
  return <AppShell nav={USER_NAV} name={p.full_name} roleLabel={p.department?.name ?? "No department"} logoutAction={logout}>{children}</AppShell>;
}
