"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Loader2, Pencil, Plus } from "lucide-react";
import type { DocumentRow } from "@/lib/types";
import { DOC_TYPES, PRIORITIES, STATUSES } from "@/lib/constants";
import { createDocument, updateDocument } from "@/lib/actions/documents";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type Dept = { id: string; name: string };
export type Person = { id: string; full_name: string; department_id: string | null };
const F = ({ label, id, children, wide }: { label: string; id: string; children: React.ReactNode; wide?: boolean }) => (
  <div className={wide ? "space-y-2 sm:col-span-2" : "space-y-2"}><Label htmlFor={id}>{label}</Label>{children}</div>
);

export function DocumentForm({ doc, departments, personnel, defaultType }: { doc?: DocumentRow; departments: Dept[]; personnel: Person[]; defaultType?: string }) {
  const [open, setOpen] = useState(false);
  const [dept, setDept] = useState(doc?.assigned_department_id ?? "");
  const [pending, start] = useTransition();
  const people = personnel.filter((p) => !dept || p.department_id === dept);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    start(async () => {
      const r = doc ? await updateDocument(doc.id, fd) : await createDocument(fd);
      if (!r.ok) return toast.error(r.error);
      toast.success("tracking_number" in r ? `Registered ${r.tracking_number}` : "Document updated");
      setOpen(false);
    });
  };
  return (
    <>
      {doc ? <Button variant="outline" onClick={() => setOpen(true)}><Pencil className="h-4 w-4" />Edit</Button>
           : <Button variant="success" onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Register document</Button>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogTitle>{doc ? `Edit ${doc.tracking_number}` : "Register document"}</DialogTitle>
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <F label="Tracking number" id="tn"><Input id="tn" value={doc?.tracking_number ?? "Auto-generated (PT-YYYY-00001)"} disabled readOnly /></F>
            <F label="Document type" id="document_type"><Select id="document_type" name="document_type" defaultValue={doc?.document_type ?? defaultType ?? "Incoming"}>{DOC_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></F>
            <F label="Reference number" id="reference_number"><Input id="reference_number" name="reference_number" defaultValue={doc?.reference_number ?? ""} /></F>
            <F label="Date received" id="date_received"><Input id="date_received" name="date_received" type="date" defaultValue={doc?.date_received ?? new Date().toISOString().slice(0, 10)} required /></F>
            <F label="Subject / document title" id="subject" wide><Input id="subject" name="subject" defaultValue={doc?.subject} required maxLength={500} /></F>
            <F label="Sender / originating office" id="sender"><Input id="sender" name="sender" defaultValue={doc?.sender} required /></F>
            <F label="Receiving office" id="receiving_office"><Input id="receiving_office" name="receiving_office" defaultValue={doc?.receiving_office ?? ""} /></F>
            <F label="Description" id="description" wide><Textarea id="description" name="description" defaultValue={doc?.description ?? ""} /></F>
            <F label="Priority" id="priority"><Select id="priority" name="priority" defaultValue={doc?.priority ?? "Normal"}>{PRIORITIES.map((t) => <option key={t}>{t}</option>)}</Select></F>
            <F label="Current status" id="status"><Select id="status" name="status" defaultValue={doc?.status ?? "Received"}>{STATUSES.map((t) => <option key={t}>{t}</option>)}</Select></F>
            <F label="Assigned department" id="assigned_department_id">
              <Select id="assigned_department_id" name="assigned_department_id" value={dept} onChange={(e) => setDept(e.target.value)}>
                <option value="">— None —</option>{departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></F>
            <F label="Assigned personnel" id="assigned_to">
              <Select key={dept} id="assigned_to" name="assigned_to" defaultValue={dept === (doc?.assigned_department_id ?? "") ? doc?.assigned_to ?? "" : ""}>
                <option value="">— None —</option>{people.map((p) => <option key={p.id} value={p.id}>{p.full_name}</option>)}</Select></F>
            <F label="Remarks" id="remarks" wide><Textarea id="remarks" name="remarks" defaultValue={doc?.remarks ?? ""} /></F>
            <Button type="submit" className="sm:col-span-2" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}{doc ? "Save changes" : "Register document"}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
