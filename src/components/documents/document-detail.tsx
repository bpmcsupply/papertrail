import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DOC_SELECT, TRACK_SELECT } from "@/lib/documents";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { DocumentRow, TrackingRow } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DocumentForm } from "./document-form";
import { DeleteDocumentButton } from "./delete-button";
import { RouteForm } from "./route-form";
import { Timeline } from "./timeline";
import { PriorityBadge, StatusBadge } from "./badges";

const uuidRe = /^[0-9a-f-]{36}$/i;
export async function DocumentDetail({ id, listHref, isAdmin }: { id: string; listHref: string; isAdmin: boolean }) {
  if (!uuidRe.test(id)) notFound();
  const sb = await createClient(); // RLS decides whether this user may see the document
  const { data } = await sb.from("documents").select(DOC_SELECT).eq("id", id).maybeSingle();
  if (!data) notFound();
  const doc = data as unknown as DocumentRow;
  const [track, depts, people] = await Promise.all([
    sb.from("document_tracking").select(TRACK_SELECT).eq("document_id", id).order("created_at", { ascending: false }),
    sb.from("departments").select("id,name").eq("is_active", true).order("name"),
    sb.from("profiles").select("id,full_name,department_id").eq("is_active", true).order("full_name"),
  ]);
  const departments = depts.data ?? [], personnel = people.data ?? [];
  const fields: [string, React.ReactNode][] = [
    ["Document type", doc.document_type], ["Reference number", doc.reference_number ?? "—"], ["Sender / originating office", doc.sender],
    ["Receiving office", doc.receiving_office ?? "—"], ["Date received", fmtDate(doc.date_received)], ["Assigned department", doc.department?.name ?? "—"],
    ["Assigned personnel", doc.assignee?.full_name ?? "—"], ["Registered", fmtDateTime(doc.created_at)],
  ];
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm"><Link href={listHref}><ArrowLeft className="h-4 w-4" />Back</Link></Button>
        {isAdmin && <div className="flex gap-2"><DocumentForm doc={doc} departments={departments} personnel={personnel} /><DeleteDocumentButton id={doc.id} tracking={doc.tracking_number} redirectTo={listHref} label /></div>}
      </div>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2"><CardTitle className="text-xl text-primary">{doc.tracking_number}</CardTitle><StatusBadge status={doc.status} /><PriorityBadge priority={doc.priority} /></div>
          <p className="pt-1 text-base">{doc.subject}</p>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">{fields.map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}</dl>
          {doc.description && <div className="mt-4 text-sm"><div className="text-xs text-muted-foreground">Description</div><p className="whitespace-pre-wrap">{doc.description}</p></div>}
          {doc.remarks && <div className="mt-3 text-sm"><div className="text-xs text-muted-foreground">Latest remarks</div><p className="whitespace-pre-wrap">{doc.remarks}</p></div>}
        </CardContent>
      </Card>
      <Card><CardHeader><CardTitle>Update status / forward document</CardTitle></CardHeader>
        <CardContent><RouteForm doc={doc} departments={departments} personnel={personnel} listHref={listHref} /></CardContent></Card>
      <Card><CardHeader><CardTitle>Tracking history</CardTitle></CardHeader>
        <CardContent><Timeline rows={(track.data ?? []) as unknown as TrackingRow[]} /></CardContent></Card>
    </div>
  );
}
