import Link from "next/link";
import { FilePlus2, ScrollText, Users, BarChart3 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DOC_SELECT } from "@/lib/documents";
import { STATUSES } from "@/lib/constants";
import { fmtDateTime } from "@/lib/format";
import type { DocumentRow } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChartCard, EMPTY_STATS, StatCard, type Stats } from "@/components/dashboard/widgets";
import { StatusBadge } from "@/components/documents/badges";

export default async function AdminDashboard() {
  const sb = await createClient();
  const [st, latest, logs] = await Promise.all([
    sb.rpc("dashboard_stats"),
    sb.from("documents").select(DOC_SELECT).order("created_at", { ascending: false }).limit(5),
    sb.from("activity_logs").select("id,action,details,created_at,user:profiles!user_id(full_name)").order("created_at", { ascending: false }).limit(8),
  ]);
  const stats: Stats = { ...EMPTY_STATS, ...(st.data ?? {}) };
  const s = stats.by_status;
  const docs = (latest.data ?? []) as unknown as DocumentRow[];
  const activity = (logs.data ?? []) as unknown as { id: string; action: string; created_at: string; user: { full_name: string } | null }[];
  return (
    <div className="space-y-6">
      {st.error && <Card className="border-destructive p-4 text-sm text-destructive">Statistics unavailable ({st.error.code}). Run migration 003 in Supabase.</Card>}
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="success"><Link href="/admin/documents"><FilePlus2 className="h-4 w-4" />Register document</Link></Button>
        <Button asChild variant="outline"><Link href="/admin/users"><Users className="h-4 w-4" />Manage users</Link></Button>
        <Button asChild variant="outline"><Link href="/admin/reports"><BarChart3 className="h-4 w-4" />Reports</Link></Button>
        <Button asChild variant="outline"><Link href="/admin/activity-logs"><ScrollText className="h-4 w-4" />Activity logs</Link></Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total documents" value={stats.total} /><StatCard label="Incoming" value={stats.incoming} /><StatCard label="Outgoing" value={stats.outgoing} />
        <StatCard label="Pending" value={s["Pending"] ?? 0} accent /><StatCard label="Under review" value={s["Under Review"] ?? 0} accent />
        <StatCard label="Completed" value={s["Completed"] ?? 0} accent /><StatCard label="Archived" value={s["Archived"] ?? 0} accent />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <BarChartCard title="Documents by status" items={STATUSES.map((k) => ({ label: k, value: s[k] ?? 0 }))} />
        <BarChartCard title="Documents by department" items={stats.by_department.map((d) => ({ label: d.name, value: d.count }))} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card><CardHeader><CardTitle>Latest registered documents</CardTitle></CardHeader><CardContent className="space-y-3">
          {docs.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No documents registered yet.</p>}
          {docs.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-2 text-sm">
              <div className="min-w-0"><Link className="font-medium text-primary hover:underline" href={`/admin/documents/${d.id}`}>{d.tracking_number}</Link><div className="truncate text-xs text-muted-foreground">{d.subject}</div></div>
              <StatusBadge status={d.status} />
            </div>))}
        </CardContent></Card>
        <Card><CardHeader><CardTitle>Recent activities</CardTitle></CardHeader><CardContent className="space-y-3">
          {activity.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No activity yet.</p>}
          {activity.map((a) => (
            <div key={a.id} className="text-sm"><span className="font-medium">{a.user?.full_name ?? "System"}</span> <span className="text-muted-foreground">{a.action.replace(/[._]/g, " ")}</span>
              <div className="text-xs text-muted-foreground">{fmtDateTime(a.created_at)}</div></div>))}
        </CardContent></Card>
      </div>
    </div>
  );
}
