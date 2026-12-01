import Link from "next/link";
import { FileX, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { DOC_TYPES, PRIORITIES, STATUSES } from "@/lib/constants";
import { listDocuments, parseFilters, type SP } from "@/lib/documents";
import { fmtDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { DocumentForm } from "./document-form";
import { DeleteDocumentButton } from "./delete-button";
import { PriorityBadge, StatusBadge } from "./badges";

export async function DocumentList({ path, detailBase, sp, lockType, isAdmin, emptyHint }: {
  path: string; detailBase: string; sp: SP; lockType?: string; isAdmin: boolean; emptyHint?: string;
}) {
  const sb = await createClient();
  const f = parseFilters(sp, lockType);
  const [{ docs, total, pageSize }, depts, people] = await Promise.all([
    listDocuments(sb, f),
    sb.from("departments").select("id,name").order("name"),
    isAdmin ? sb.from("profiles").select("id,full_name,department_id").eq("is_active", true).order("full_name") : Promise.resolve({ data: [] }),
  ]);
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const href = (page: number) => {
    const q = new URLSearchParams();
    (["q", "type", "status", "department", "priority", "from", "to"] as const).forEach((k) => { if (f[k] && !(k === "type" && lockType)) q.set(k, f[k]); });
    q.set("page", String(page));
    return `${path}?${q}`;
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">{total} document(s) found</p>
        {isAdmin && <DocumentForm departments={depts.data ?? []} personnel={people.data ?? []} defaultType={lockType} />}
      </div>
      <Card className="p-4">
        <form action={path} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative sm:col-span-2"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input name="q" defaultValue={f.q} className="pl-8" placeholder="Tracking no., reference no., subject or sender" /></div>
          {!lockType && <Select name="type" defaultValue={f.type}><option value="">All types</option>{DOC_TYPES.map((t) => <option key={t}>{t}</option>)}</Select>}
          <Select name="status" defaultValue={f.status}><option value="">All statuses</option>{STATUSES.map((t) => <option key={t}>{t}</option>)}</Select>
          <Select name="department" defaultValue={f.department}><option value="">All departments</option>{(depts.data ?? []).map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select>
          <Select name="priority" defaultValue={f.priority}><option value="">All priorities</option>{PRIORITIES.map((t) => <option key={t}>{t}</option>)}</Select>
          <Input name="from" type="date" defaultValue={f.from} aria-label="Date from" />
          <Input name="to" type="date" defaultValue={f.to} aria-label="Date to" />
          <div className="flex gap-2"><Button type="submit">Apply</Button><Button asChild variant="outline"><Link href={path}>Reset</Link></Button></div>
        </form>
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr><th className="p-3">Tracking no.</th><th className="p-3">Subject</th><th className="hidden p-3 lg:table-cell">Type</th><th className="hidden p-3 md:table-cell">Sender</th>
              <th className="p-3">Status</th><th className="hidden p-3 md:table-cell">Priority</th><th className="hidden p-3 lg:table-cell">Department</th><th className="hidden p-3 lg:table-cell">Received</th>{isAdmin && <th className="p-3" />}</tr>
          </thead>
          <tbody>
            {docs.length === 0 && <tr><td colSpan={9} className="p-10 text-center text-muted-foreground"><FileX className="mx-auto mb-2 h-8 w-8 opacity-40" />No documents found.{emptyHint && <div className="text-xs">{emptyHint}</div>}</td></tr>}
            {docs.map((d) => (
              <tr key={d.id} className="border-b last:border-0 hover:bg-muted/40">
                <td className="p-3 font-medium"><Link className="text-primary underline-offset-2 hover:underline" href={`${detailBase}/${d.id}`}>{d.tracking_number}</Link></td>
                <td className="max-w-[16rem] truncate p-3">{d.subject}</td><td className="hidden p-3 lg:table-cell">{d.document_type}</td>
                <td className="hidden max-w-[10rem] truncate p-3 md:table-cell">{d.sender}</td><td className="p-3"><StatusBadge status={d.status} /></td>
                <td className="hidden p-3 md:table-cell"><PriorityBadge priority={d.priority} /></td><td className="hidden p-3 lg:table-cell">{d.department?.name ?? "—"}</td>
                <td className="hidden p-3 lg:table-cell">{fmtDate(d.date_received)}</td>
                {isAdmin && <td className="p-3 text-right"><DeleteDocumentButton id={d.id} tracking={d.tracking_number} /></td>}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      {pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Page {f.page} of {pages}</span>
          <div className="flex gap-2">
            {f.page > 1 && <Button asChild variant="outline" size="sm"><Link href={href(f.page - 1)}>Previous</Link></Button>}
            {f.page < pages && <Button asChild variant="outline" size="sm"><Link href={href(f.page + 1)}>Next</Link></Button>}
          </div>
        </div>
      )}
    </div>
  );
}
