import { z } from "zod";
import { USER_ROLES } from "../types/auth.js";

const password = z
  .string()
  .min(8, "Use at least 8 characters.")
  .refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "Password exceeds the supported length.",
  );

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255),
  role: z.enum(USER_ROLES),
  employeeId: z.number().int().positive().nullable().optional(),
  isActive: z.boolean().default(true),
  password,
});

/** On edit, an omitted or null password keeps the current one. */
export const updateUserSchema = createUserSchema.extend({
  isActive: z.boolean(),
  password: password.nullable().optional(),
});

export const auditQuerySchema = z.object({
  tableName: z.string().trim().min(1).optional(),
  action: z.enum(["INSERT", "UPDATE", "DELETE"]).optional(),
  limit: z.coerce.number().int().min(1).max(500).default(200),
  offset: z.coerce.number().int().min(0).default(0),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type AuditQuery = z.infer<typeof auditQuerySchema>;
