"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Send } from "lucide-react";
import type { DocumentRow } from "@/lib/types";
import { STATUSES } from "@/lib/constants";
import { routeDocument } from "@/lib/actions/documents";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Dept, Person } from "./document-form";

export function RouteForm({ doc, departments, personnel, listHref }: { doc: DocumentRow; departments: Dept[]; personnel: Person[]; listHref: string }) {
  const [dept, setDept] = useState(doc.assigned_department_id ?? "");
  const [pending, start] = useTransition();
  const router = useRouter();
  const people = personnel.filter((p) => !dept || p.department_id === dept);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const r = await routeDocument(doc.id, fd);
      if (!r.ok) return toast.error(r.error);
      toast.success("Movement recorded in tracking history");
      if (r.leftAccess) router.push(listHref); // document moved outside this user's access
    });
  };
  return (
    <form key={doc.updated_at} onSubmit={submit} className="grid gap-4 sm:grid-cols-3">
      <div className="space-y-2"><Label htmlFor="r-status">Status</Label>
        <Select id="r-status" name="status" defaultValue={doc.status}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</Select></div>
      <div className="space-y-2"><Label htmlFor="r-dept">Forward to department</Label>
        <Select id="r-dept" name="assigned_department_id" value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="">— None —</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
      <div className="space-y-2"><Label htmlFor="r-person">Assign personnel</Label>
        <Select key={dept} id="r-person" name="assigned_to" defaultValue={dept === (doc.assigned_department_id ?? "") ? doc.assigned_to ?? "" : ""}>
          <option value="">— None —</option>{people.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</Select></div>
      <div className="space-y-2 sm:col-span-3"><Label htmlFor="r-remarks">Remarks for this transaction</Label><Textarea id="r-remarks" name="remarks" /></div>
      <div className="sm:col-span-3"><Button type="submit" variant="success" disabled={pending}>{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Record movement</Button></div>
    </form>
  );
}
