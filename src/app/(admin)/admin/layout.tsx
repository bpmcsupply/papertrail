import { AppShell } from "@/components/layout/app-shell";
import { requireAdmin } from "@/lib/auth";
import { logout } from "@/lib/actions/auth";
import { ADMIN_NAV } from "@/lib/nav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const p = await requireAdmin(); // server-side role check on every admin request
  return <AppShell nav={ADMIN_NAV} name={p.full_name} roleLabel="Administrator" logoutAction={logout}>{children}</AppShell>;
}
