import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { DOC_SELECT } from "@/lib/documents";
import { STATUSES } from "@/lib/constants";
import type { DocumentRow } from "@/lib/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChartCard, EMPTY_STATS, StatCard, type Stats } from "@/components/dashboard/widgets";
import { StatusBadge } from "@/components/documents/badges";

export default async function UserDashboard() {
  const p = await requireUser();
  const sb = await createClient();
  const [st, latest, notifs] = await Promise.all([
    sb.rpc("dashboard_stats"), // SECURITY INVOKER: RLS limits counts to this user's documents
    sb.from("documents").select(DOC_SELECT).order("updated_at", { ascending: false }).limit(6),
    sb.from("notifications").select("*", { count: "exact", head: true }).eq("user_id", p.id).eq("is_read", false),
  ]);
  const stats: Stats = { ...EMPTY_STATS, ...(st.data ?? {}) };
  const docs = (latest.data ?? []) as unknown as DocumentRow[];
  return (
    <div className="space-y-6">
      {st.error && <Card className="border-destructive p-4 text-sm text-destructive">Statistics unavailable ({st.error.code}). Ask the administrator to run migration 003.</Card>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="My documents" value={stats.total} /><StatCard label="Pending" value={stats.by_status["Pending"] ?? 0} accent />
        <StatCard label="Under review" value={stats.by_status["Under Review"] ?? 0} accent /><StatCard label="Unread notifications" value={notifs.count ?? 0} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <BarChartCard title="My documents by status" items={STATUSES.map((k) => ({ label: k, value: stats.by_status[k] ?? 0 }))} />
        <Card><CardHeader><CardTitle>Recently updated</CardTitle></CardHeader><CardContent className="space-y-3">
          {docs.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No documents assigned to you or your department.</p>}
          {docs.map((d) => (
            <div key={d.id} className="flex items-center justify-between gap-2 text-sm">
              <div className="min-w-0"><Link className="font-medium text-primary hover:underline" href={`/my-documents/${d.id}`}>{d.tracking_number}</Link><div className="truncate text-xs text-muted-foreground">{d.subject}</div></div>
              <StatusBadge status={d.status} />
            </div>))}
        </CardContent></Card>
      </div>
    </div>
  );
}
