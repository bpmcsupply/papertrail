export type Role = "admin" | "user";
export type Department = {
  id: string; name: string; code: string; description: string | null;
  is_active: boolean; created_at: string;
};
export type Profile = {
  id: string; full_name: string; username: string | null; email: string;
  role: Role; department_id: string | null; is_active: boolean; created_at: string;
  department?: { id: string; name: string; code: string } | null;
};
export type ActionResult = { ok: true } | { ok: false; error: string };
