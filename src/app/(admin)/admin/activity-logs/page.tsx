import Link from "next/link";
import { ScrollText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { fmtDateTime } from "@/lib/format";
import type { SP } from "@/lib/documents";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/input";

const AREAS = ["auth", "document", "user", "department", "profile"];
const PAGE = 20;
export default async function ActivityLogsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const area = AREAS.includes(one(sp.area)) ? one(sp.area) : "";
  const page = Math.max(1, parseInt(one(sp.page)) || 1);
  const sb = await createClient();
  let q = sb.from("activity_logs").select("id,action,entity_type,details,created_at,user:profiles!user_id(full_name)", { count: "exact" }).order("created_at", { ascending: false });
  if (area) q = q.like("action", `${area}.%`);
  const { data, count } = await q.range((page - 1) * PAGE, page * PAGE - 1);
  const rows = (data ?? []) as unknown as { id: string; action: string; details: Record<string, unknown> | null; created_at: string; user: { full_name: string } | null }[];
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const link = (n: number) => `/admin/activity-logs?${new URLSearchParams({ ...(area ? { area } : {}), page: String(n) })}`;
  return (
    <div className="space-y-4">
      <form action="/admin/activity-logs" className="flex gap-2">
        <Select name="area" defaultValue={area} className="w-48"><option value="">All activities</option>{AREAS.map((a) => <option key={a} value={a}>{a}</option>)}</Select>
        <Button type="submit">Filter</Button>
      </form>
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground"><tr><th className="p-3">When</th><th className="p-3">User</th><th className="p-3">Action</th><th className="hidden p-3 md:table-cell">Details</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={4} className="p-10 text-center text-muted-foreground"><ScrollText className="mx-auto mb-2 h-8 w-8 opacity-40" />No activity recorded.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-b last:border-0">
                <td className="whitespace-nowrap p-3">{fmtDateTime(r.created_at)}</td><td className="p-3">{r.user?.full_name ?? "System"}</td>
                <td className="p-3 font-medium">{r.action}</td>
                <td className="hidden max-w-md truncate p-3 text-muted-foreground md:table-cell">{r.details ? Object.entries(r.details).map(([k, v]) => `${k}: ${String(v)}`).join(" · ") : ""}</td>
              </tr>))}
          </tbody>
        </table>
      </Card>
      {pages > 1 && <div className="flex items-center justify-between text-sm"><span className="text-muted-foreground">Page {page} of {pages}</span>
        <div className="flex gap-2">{page > 1 && <Button asChild variant="outline" size="sm"><Link href={link(page - 1)}>Previous</Link></Button>}{page < pages && <Button asChild variant="outline" size="sm"><Link href={link(page + 1)}>Next</Link></Button>}</div></div>}
    </div>
  );
}
