import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { DOC_TYPES, PRIORITIES, STATUSES } from "./constants";

export type SP = Record<string, string | string[] | undefined>;
export type DocFilters = { q: string; type: string; status: string; department: string; priority: string; from: string; to: string; page: number };
const uuidRe = /^[0-9a-f-]{36}$/i, dateRe = /^\d{4}-\d{2}-\d{2}$/;

export function parseFilters(sp: SP, lockType?: string): DocFilters {
  const g = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v)?.trim() ?? ""; };
  const inList = (v: string, l: readonly string[]) => (l.includes(v) ? v : "");
  return {
    q: g("q").slice(0, 100), type: lockType ?? inList(g("type"), DOC_TYPES), status: inList(g("status"), STATUSES),
    department: uuidRe.test(g("department")) ? g("department") : "", priority: inList(g("priority"), PRIORITIES),
    from: dateRe.test(g("from")) ? g("from") : "", to: dateRe.test(g("to")) ? g("to") : "",
    page: Math.max(1, parseInt(g("page")) || 1),
  };
}
export const DOC_SELECT = "*, department:departments!assigned_department_id(id,name), assignee:profiles!assigned_to(id,full_name)";
export const TRACK_SELECT = "*, prev:departments!previous_department_id(name), curr:departments!current_department_id(name), assignee:profiles!assigned_to(full_name), processor:profiles!processed_by(full_name)";

export async function listDocuments(sb: SupabaseClient, f: DocFilters, pageSize = 10) {
  let q = sb.from("documents").select(DOC_SELECT, { count: "exact" }).order("created_at", { ascending: false });
  const term = f.q.replace(/[,()%*\\"':]/g, " ").trim(); // strip PostgREST filter-syntax characters
  if (term) q = q.or(`tracking_number.ilike.%${term}%,reference_number.ilike.%${term}%,subject.ilike.%${term}%,sender.ilike.%${term}%`);
  if (f.type) q = q.eq("document_type", f.type);
  if (f.status) q = q.eq("status", f.status);
  if (f.department) q = q.eq("assigned_department_id", f.department);
  if (f.priority) q = q.eq("priority", f.priority);
  if (f.from) q = q.gte("date_received", f.from);
  if (f.to) q = q.lte("date_received", f.to);
  const start = (f.page - 1) * pageSize;
  const { data, count } = await q.range(start, start + pageSize - 1);
  return { docs: (data ?? []) as unknown as import("./types").DocumentRow[], total: count ?? 0, pageSize };
}
