import Link from "next/link";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { TRACK_SELECT, type SP } from "@/lib/documents";
import type { TrackingRow } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Timeline } from "./timeline";
import { StatusBadge } from "./badges";

export async function TrackingLookup({ path, detailBase, sp }: { path: string; detailBase: string; sp: SP }) {
  const raw = sp.q; const q = ((Array.isArray(raw) ? raw[0] : raw) ?? "").replace(/[,()%*\\"':]/g, " ").trim().slice(0, 100);
  const sb = await createClient();
  let docs: { id: string; tracking_number: string; subject: string; status: string }[] = [];
  let rows: TrackingRow[] = [];
  if (q) {
    const found = await sb.from("documents").select("id,tracking_number,subject,status")
      .or(`tracking_number.ilike.%${q}%,reference_number.ilike.%${q}%,subject.ilike.%${q}%`).order("created_at", { ascending: false }).limit(5);
    docs = found.data ?? [];
    if (docs.length) rows = ((await sb.from("document_tracking").select(TRACK_SELECT).in("document_id", docs.map((d) => d.id)).order("created_at", { ascending: false })).data ?? []) as unknown as TrackingRow[];
  } else {
    rows = ((await sb.from("document_tracking").select(TRACK_SELECT).order("created_at", { ascending: false }).limit(15)).data ?? []) as unknown as TrackingRow[];
  }
  return (
    <div className="space-y-4">
      <Card className="p-4"><form action={path} className="flex gap-2">
        <div className="relative flex-1"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input name="q" defaultValue={q} className="pl-8" placeholder="Enter tracking no. (e.g. PT-2026-00001), reference no. or subject" /></div>
        <Button type="submit">Track</Button>{q && <Button asChild variant="outline"><Link href={path}>Clear</Link></Button>}</form></Card>
      {q ? (docs.length === 0 ? <Card className="p-10 text-center text-sm text-muted-foreground">No matching document found.</Card> :
        docs.map((d) => (
          <Card key={d.id}><CardHeader><div className="flex flex-wrap items-center gap-2"><Link className="font-semibold text-primary hover:underline" href={`${detailBase}/${d.id}`}>{d.tracking_number}</Link><StatusBadge status={d.status} /></div><p className="text-sm text-muted-foreground">{d.subject}</p></CardHeader>
            <CardContent><Timeline rows={rows.filter((r) => r.document_id === d.id)} /></CardContent></Card>
        ))) : (
        <Card><CardHeader><CardTitle>Recent movements</CardTitle></CardHeader><CardContent><Timeline rows={rows} showNumber /></CardContent></Card>
      )}
    </div>
  );
}
