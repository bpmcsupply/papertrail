"use client";
import { useMemo, useState, useTransition } from "react";
import { toast } from "sonner";
import { KeyRound, Loader2, Pencil, Plus, Power, Search, Users } from "lucide-react";
import type { ActionResult, Department, Profile } from "@/lib/types";
import { createUser, resetUserPassword, setUserActive, updateUser } from "@/lib/actions/users";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Input, Select } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function UsersClient({ meId, users, departments }: { meId: string; users: Profile[]; departments: Department[] }) {
  const [form, setForm] = useState<{ open: boolean; user: Profile | null }>({ open: false, user: null });
  const [resetFor, setResetFor] = useState<Profile | null>(null);
  const [q, setQ] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<ActionResult>, ok: string, after?: () => void) =>
    start(async () => { const r = await fn(); if (r.ok) { toast.success(ok); after?.(); } else toast.error(r.error); });
  const rows = useMemo(() => {
    const s = q.toLowerCase();
    return users.filter((u) => [u.full_name, u.email, u.username ?? "", u.department?.name ?? ""].some((x) => x.toLowerCase().includes(s)));
  }, [users, q]);
  const u = form.user;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full sm:w-72"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input className="pl-8" placeholder="Search users..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Button variant="success" onClick={() => setForm({ open: true, user: null })}><Plus className="h-4 w-4" />Add user</Button>
      </div>
      <Card className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-muted/50 text-xs uppercase text-muted-foreground">
            <tr><th className="p-3">Name</th><th className="hidden p-3 md:table-cell">Email / Username</th><th className="p-3">Role</th><th className="hidden p-3 md:table-cell">Department</th><th className="p-3">Status</th><th className="p-3 text-right">Actions</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={6} className="p-10 text-center text-muted-foreground"><Users className="mx-auto mb-2 h-8 w-8 opacity-40" />No users found.</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-b last:border-0">
                <td className="p-3 font-medium">{r.full_name}</td>
                <td className="hidden p-3 md:table-cell">{r.email}{r.username && <span className="text-muted-foreground"> · @{r.username}</span>}</td>
                <td className="p-3"><Badge tone={r.role === "admin" ? "navy" : "gray"}>{r.role === "admin" ? "Administrator" : "User"}</Badge></td>
                <td className="hidden p-3 md:table-cell">{r.department?.name ?? "—"}</td>
                <td className="p-3"><Badge tone={r.is_active ? "green" : "red"}>{r.is_active ? "Active" : "Deactivated"}</Badge></td>
                <td className="p-3"><div className="flex justify-end gap-1">
                  <Button size="icon" variant="ghost" title="Edit" onClick={() => setForm({ open: true, user: r })}><Pencil className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" title="Reset password" onClick={() => setResetFor(r)}><KeyRound className="h-4 w-4" /></Button>
                  <Button size="icon" variant="ghost" title={r.is_active ? "Deactivate" : "Activate"} disabled={pending || r.id === meId}
                    onClick={() => confirm(`${r.is_active ? "Deactivate" : "Activate"} ${r.full_name}?`) && run(() => setUserActive(r.id, !r.is_active), r.is_active ? "Account deactivated" : "Account activated")}><Power className="h-4 w-4" /></Button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Dialog open={form.open} onOpenChange={(o) => setForm((f) => ({ ...f, open: o }))}>
        <DialogContent>
          <DialogTitle>{u ? "Edit user" : "Add user"}</DialogTitle>
          <form key={u?.id ?? "new"} className="space-y-4"
            onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget);
              run(() => (u ? updateUser(u.id, fd) : createUser(fd)), "User saved", () => setForm({ open: false, user: null })); }}>
            <div className="space-y-2"><Label htmlFor="full_name">Full name</Label><Input id="full_name" name="full_name" defaultValue={u?.full_name} required /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="email">Email</Label><Input id="email" name="email" type="email" defaultValue={u?.email} required /></div>
              <div className="space-y-2"><Label htmlFor="username">Username</Label><Input id="username" name="username" defaultValue={u?.username ?? ""} /></div>
            </div>
            {!u && <div className="space-y-2"><Label htmlFor="password">Temporary password</Label><Input id="password" name="password" type="password" minLength={8} autoComplete="new-password" required /></div>}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="role">Role</Label>
                <Select id="role" name="role" defaultValue={u?.role ?? "user"}><option value="user">Regular user</option><option value="admin">Administrator</option></Select></div>
              <div className="space-y-2"><Label htmlFor="department_id">Department</Label>
                <Select id="department_id" name="department_id" defaultValue={u?.department_id ?? ""}><option value="">— None —</option>
                  {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
            </div>
            <Button type="submit" className="w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Save</Button>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!resetFor} onOpenChange={(o) => !o && setResetFor(null)}>
        <DialogContent>
          <DialogTitle>Reset password: {resetFor?.full_name}</DialogTitle>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const pw = String(new FormData(e.currentTarget).get("password"));
            run(() => resetUserPassword(resetFor!.id, pw), "Password reset", () => setResetFor(null)); }}>
            <div className="space-y-2"><Label htmlFor="rp">New password</Label><Input id="rp" name="password" type="password" minLength={8} autoComplete="new-password" required /></div>
            <Button type="submit" className="w-full" disabled={pending}>{pending && <Loader2 className="h-4 w-4 animate-spin" />}Reset password</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
