import { ArrowRight, History } from "lucide-react";
import type { TrackingRow } from "@/lib/types";
import { fmtDateTime } from "@/lib/format";
import { StatusBadge } from "./badges";

export function Timeline({ rows, showNumber }: { rows: TrackingRow[]; showNumber?: boolean }) {
  if (!rows.length) return <div className="p-8 text-center text-sm text-muted-foreground"><History className="mx-auto mb-2 h-8 w-8 opacity-40" />No tracking records yet.</div>;
  return (
    <ol className="relative ml-2 space-y-5 border-l pl-6">
      {rows.map((r) => (
        <li key={r.id} className="relative">
          <span className="absolute -left-[31px] top-1 h-3 w-3 rounded-full border-2 border-background bg-brand" />
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={r.status} />
            {showNumber && <span className="text-sm font-medium">{r.tracking_number}</span>}
            <span className="text-xs text-muted-foreground">{fmtDateTime(r.created_at)}</span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1 text-sm">
            <span>{r.prev?.name ?? "Origin"}</span><ArrowRight className="h-3 w-3 text-muted-foreground" /><span className="font-medium">{r.curr?.name ?? "Unassigned"}</span>
          </div>
          <div className="mt-1 text-xs text-muted-foreground">
            Received {fmtDateTime(r.received_at)} · Forwarded {fmtDateTime(r.forwarded_at)} · Personnel: {r.assignee?.full_name ?? "—"} · Processed by: {r.processor?.full_name ?? "System"}
          </div>
          {r.remarks && <p className="mt-1 text-sm">{r.remarks}</p>}
        </li>
      ))}
    </ol>
  );
}
