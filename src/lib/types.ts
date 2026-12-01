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
export type ActionResult<T extends object = object> = ({ ok: true } & T) | { ok: false; error: string };
export type DocumentRow = {
  id: string; tracking_number: string; document_type: string; reference_number: string | null; subject: string;
  sender: string; receiving_office: string | null; date_received: string; description: string | null;
  priority: string; status: string; assigned_department_id: string | null; assigned_to: string | null;
  remarks: string | null; created_at: string; updated_at: string;
  department?: { id: string; name: string } | null; assignee?: { id: string; full_name: string } | null;
};
export type TrackingRow = {
  id: string; document_id: string; tracking_number: string; status: string; received_at: string;
  forwarded_at: string | null; remarks: string | null; created_at: string;
  prev?: { name: string } | null; curr?: { name: string } | null;
  assignee?: { full_name: string } | null; processor?: { full_name: string } | null;
};
