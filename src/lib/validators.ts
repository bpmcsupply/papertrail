import { z } from "zod";
const optUuid = z.string().uuid().optional().or(z.literal(""));
export const departmentSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(120),
  code: z.string().trim().min(2, "Code must be 2-12 characters").max(12).transform((s) => s.toUpperCase()),
  description: z.string().trim().max(500).optional(),
});
export const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(72);
export const userCreateSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,30}$/, "Username: 3-30 letters, digits, . _ -").optional().or(z.literal("")),
  password: passwordSchema,
  role: z.enum(["admin", "user"]),
  department_id: optUuid,
});
export const userUpdateSchema = userCreateSchema.omit({ password: true });

import { DOC_TYPES, PRIORITIES, STATUSES } from "./constants";
const opt = (max: number) => z.string().trim().max(max).optional();
export const documentSchema = z.object({
  document_type: z.enum(DOC_TYPES),
  reference_number: opt(100),
  subject: z.string().trim().min(1, "Subject is required").max(500),
  sender: z.string().trim().min(1, "Sender / originating office is required").max(200),
  receiving_office: opt(200),
  date_received: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
  description: opt(5000),
  priority: z.enum(PRIORITIES),
  status: z.enum(STATUSES),
  assigned_department_id: optUuid,
  assigned_to: optUuid,
  remarks: opt(2000),
});
export const routeSchema = z.object({
  status: z.enum(STATUSES), assigned_department_id: optUuid, assigned_to: optUuid, remarks: opt(2000),
});
