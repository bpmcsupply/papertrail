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
