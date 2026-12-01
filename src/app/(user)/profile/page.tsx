import { requireUser } from "@/lib/auth";
import { AccountPanel } from "@/components/account-panel";
export default async function ProfilePage() {
  const p = await requireUser();
  return <AccountPanel fullName={p.full_name} email={p.email} username={p.username} roleLabel={p.role === "admin" ? "Administrator" : "User"} department={p.department?.name ?? "—"} />;
}
