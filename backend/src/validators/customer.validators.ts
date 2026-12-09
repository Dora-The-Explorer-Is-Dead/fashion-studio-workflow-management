import { z } from "zod";

export const customerIdSchema = z.coerce.number().int().positive();

export const customerQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const createCustomerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(1).max(20),
  email: z.union([
    z.string().trim().email().max(255),
    z.literal(""),
    z.null(),
  ]).optional(),
  address: z.string().trim().max(5000).nullable().optional(),
});

export const updateCustomerSchema = createCustomerSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
  });

export type CustomerQuery = z.infer<typeof customerQuerySchema>;
export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;