"use client";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Building2, Loader2, Pencil, Plus, Power, Trash2 } from "lucide-react";
import type { ActionResult, Department } from "@/lib/types";
import { deleteDepartment, saveDepartment, setDepartmentActive } from "@/lib/actions/departments";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function DepartmentsClient({ departments }: { departments: Department[] }) {
  const [editing, setEditing] = useState<Department | null>(null);
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>, ok: string, after?: () => void) =>
    start(async () => { const r = await fn(); if (r.ok) { toast.success(ok); after?.(); } else toast.error(r.error); });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{departments.length} department(s)</p>
        <Button variant="success" onClick={() => { setEditing(null); setOpen(true); }}><Plus className="h-4 w-4" />Add department</Button>
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr><th className="p-3">Name</th><th className="p-3">Code</th><th className="hidden p-3 md:table-cell">Description</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody>
            {departments.length === 0 && (
              <tr><td colSpan={5} className="p-10 text-center text-muted-foreground"><Building2 className="mx-auto mb-2 h-8 w-8 opacity-40" />No departments yet.</td></tr>
            )}
            {departments.map((d) => (
              <tr key={d.id} className="border-b last:border-0">
                <td className="p-3 font-medium">{d.name}</td><td className="p-3">{d.code}</td>
                <td className="hidden p-3 text-muted-foreground md:table-cell">{d.description}</td>
                <td className="p-3"><Badge tone={d.is_active ? "green" : "gray"}>{d.is_active ? "Active" : "Inactive"}</Badge></td>
                <td className="p-3">
                  <div className="flex justify-end gap-1">
                    <Button size="icon" variant="ghost" title="Edit" onClick={() => { setEditing(d); setOpen(true); }}><Pencil className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" title={d.is_active ? "Deactivate" : "Activate"} disabled={pending}
                      onClick={() => run(() => setDepartmentActive(d.id, !d.is_active), d.is_active ? "Department deactivated" : "Department activated")}><Power className="h-4 w-4" /></Button>
                    <Button size="icon" variant="ghost" title="Delete" disabled={pending}
                      onClick={() => confirm(`Delete "${d.name}"? This cannot be undone.`) && run(() => deleteDepartment(d.id), "Department deleted")}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogTitle>{editing ? "Edit department" : "Add department"}</DialogTitle>
          <form key={editing?.id ?? "new"} className="space-y-4"
            onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); run(() => saveDepartment(editing?.id ?? null, fd), "Department saved", () => setOpen(false)); }}>
            <div className="space-y-2"><Label htmlFor="name">Name</Label><Input id="name" name="name" defaultValue={editing?.name} required /></div>
            <div className="space-y-2"><Label htmlFor="code">Code</Label><Input id="code" name="code" defaultValue={editing?.code} maxLength={12} required /></div>
            <div className="space-y-2"><Label htmlFor="description">Description</Label><Textarea id="description" name="description" defaultValue={editing?.description ?? ""} /></div>
            <Button type="submit" className="w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Save</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
