import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function UserDashboard() {
  const p = await requireUser();
  const sb = await createClient();
  const [docs, notifs] = await Promise.all([
    sb.from("documents").select("*", { count: "exact", head: true }),               // RLS limits to my dept / assignments
    sb.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", p.id).eq("is_read", false),
  ]);
  const cards = [["Documents assigned to me / my department", docs.count ?? 0], ["Unread notifications", notifs.count ?? 0]] as const;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {cards.map(([label, n]) => (
        <Card key={label}><CardHeader><CardTitle className="text-sm text-muted-foreground">{label}</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold text-primary">{n}</div></CardContent></Card>
      ))}
    </div>
  );
}
