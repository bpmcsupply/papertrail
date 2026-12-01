"use client";
import { useTransition } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { changePassword, updateOwnName } from "@/lib/actions/account";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function AccountPanel({ fullName, email, username, roleLabel, department }: { fullName: string; email: string; username: string | null; roleLabel: string; department: string }) {
  const [p1, s1] = useTransition();
  const [p2, s2] = useTransition();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <CardContent>
          <dl className="mb-4 grid grid-cols-2 gap-3 text-sm">
            <div><dt className="text-xs text-muted-foreground">Email</dt><dd className="break-all font-medium">{email}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Username</dt><dd className="font-medium">{username ?? "—"}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Role</dt><dd className="font-medium">{roleLabel}</dd></div>
            <div><dt className="text-xs text-muted-foreground">Department</dt><dd className="font-medium">{department}</dd></div>
          </dl>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget);
            s1(async () => { const r = await updateOwnName(fd); r.ok ? toast.success("Profile updated") : toast.error(r.error); }); }}>
            <div className="space-y-2"><Label htmlFor="full_name">Full name</Label><Input id="full_name" name="full_name" defaultValue={fullName} required /></div>
            <Button type="submit" disabled={p1}>{p1 && <Loader2 className="h-4 w-4 animate-spin" />}Save name</Button>
          </form>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Change password</CardTitle></CardHeader>
        <CardContent>
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget; const fd = new FormData(form);
            const [cur, nw, cf] = ["current", "next", "confirm"].map((k) => String(fd.get(k)));
            if (nw !== cf) return toast.error("New passwords do not match.");
            s2(async () => { const r = await changePassword(cur, nw); if (r.ok) { toast.success("Password changed"); form.reset(); } else toast.error(r.error); }); }}>
            <div className="space-y-2"><Label htmlFor="current">Current password</Label><Input id="current" name="current" type="password" autoComplete="current-password" required /></div>
            <div className="space-y-2"><Label htmlFor="next">New password</Label><Input id="next" name="next" type="password" minLength={8} autoComplete="new-password" required /></div>
            <div className="space-y-2"><Label htmlFor="confirm">Confirm new password</Label><Input id="confirm" name="confirm" type="password" minLength={8} autoComplete="new-password" required /></div>
            <Button type="submit" disabled={p2}>{p2 && <Loader2 className="h-4 w-4 animate-spin" />}Change password</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
