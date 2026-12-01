import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function AdminDashboard() {
  const sb = await createClient();
  const count = async (t: string) => (await sb.from(t).select("*", { count: "exact", head: true })).count ?? 0;
  const [docs, users, depts] = await Promise.all([count("documents"), count("profiles"), count("departments")]);
  const cards = [["Documents", docs], ["User accounts", users], ["Departments", depts]] as const;
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {cards.map(([label, n]) => (
        <Card key={label}><CardHeader><CardTitle className="text-sm text-muted-foreground">{label}</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold text-primary">{n}</div></CardContent></Card>
      ))}
    </div>
  );
}
