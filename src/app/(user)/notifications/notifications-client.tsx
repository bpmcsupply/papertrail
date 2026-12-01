"use client";
import Link from "next/link";
import { useTransition } from "react";
import { toast } from "sonner";
import { Bell, CheckCheck } from "lucide-react";
import { markAllNotificationsRead, markNotificationRead } from "@/lib/actions/account";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type Notif = { id: string; document_id: string | null; title: string; message: string | null; is_read: boolean; created_at: string; when: string };
export function NotificationsClient({ items }: { items: Notif[] }) {
  const [pending, start] = useTransition();
  const run = (fn: () => ReturnType<typeof markAllNotificationsRead>) => start(async () => { const r = await fn(); if (!r.ok) toast.error(r.error); });
  const unread = items.filter((n) => !n.is_read).length;
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{unread} unread</p>
        <Button variant="outline" size="sm" disabled={pending || unread === 0} onClick={() => run(() => markAllNotificationsRead())}><CheckCheck className="h-4 w-4" />Mark all as read</Button></div>
      <Card className="divide-y">
        {items.length === 0 && <div className="p-10 text-center text-sm text-muted-foreground"><Bell className="mx-auto mb-2 h-8 w-8 opacity-40" />No notifications yet.</div>}
        {items.map((n) => (
          <div key={n.id} className={cn("flex items-start justify-between gap-3 p-4 text-sm", !n.is_read && "bg-brand/5")}>
            <div className="min-w-0"><div className="font-medium">{n.title}{!n.is_read && <span className="ml-2 inline-block h-2 w-2 rounded-full bg-brand" />}</div>
              <div className="text-muted-foreground">{n.message}</div><div className="mt-1 text-xs text-muted-foreground">{n.when}</div></div>
            <div className="flex shrink-0 gap-2">
              {n.document_id && <Button asChild size="sm" variant="outline"><Link href={`/my-documents/${n.document_id}`} onClick={() => !n.is_read && markNotificationRead(n.id)}>Open</Link></Button>}
              {!n.is_read && <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => markNotificationRead(n.id))}>Mark read</Button>}
            </div>
          </div>))}
      </Card>
    </div>
  );
}
