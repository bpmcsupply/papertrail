import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { fmtDateTime } from "@/lib/format";
import { NotificationsClient, type Notif } from "./notifications-client";

export default async function NotificationsPage() {
  const me = await requireUser();
  const sb = await createClient();
  const { data } = await sb.from("notifications").select("id,document_id,title,message,is_read,created_at").eq("user_id", me.id).order("created_at", { ascending: false }).limit(50);
  const items: Notif[] = (data ?? []).map((n) => ({ ...n, when: fmtDateTime(n.created_at) }));
  return <NotificationsClient items={items} />;
}
