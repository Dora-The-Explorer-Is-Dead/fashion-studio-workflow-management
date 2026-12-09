import { z } from "zod";

export const wearerIdSchema = z.coerce.number().int().positive();

export const wearerQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const createWearerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  notes: z.string().trim().max(5000).nullable().optional(),
});

export const updateWearerSchema = createWearerSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided.",
  });

const measurementFields = [
  "chest",
  "waist",
  "hip",
  "shoulder",
  "sleeveLength",
  "shirtLength",
] as const;

const positiveMeasurement = z.number().positive().max(9999.99).nullable().optional();

export const createMeasurementSchema = z.object({
  measurementDate: z.string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format.")
    .optional(),

  chest: positiveMeasurement,
  waist: positiveMeasurement,
  hip: positiveMeasurement,
  shoulder: positiveMeasurement,
  sleeveLength: positiveMeasurement,
  shirtLength: positiveMeasurement,

  notes: z.string().trim().max(5000).nullable().optional(),
}).refine(
  (data) =>
    measurementFields.some(
      (field) => data[field] !== undefined && data[field] !== null,
    ),
  {
    message: "At least one measurement must be provided.",
  },
);

export type WearerQuery = z.infer<typeof wearerQuerySchema>;
export type CreateWearerInput = z.infer<typeof createWearerSchema>;
export type UpdateWearerInput = z.infer<typeof updateWearerSchema>;
export type CreateMeasurementInput = z.infer<typeof createMeasurementSchema>;