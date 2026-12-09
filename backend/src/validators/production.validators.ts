import { z } from "zod";

const positiveId = z.coerce.number().int().positive();

const optionalText = z.string().trim().max(2000).optional().nullable();

export const productionStageIdParamSchema = z.object({
  id: positiveId,
});

export const dressIdParamSchema = z.object({
  id: positiveId,
});

export const createProductionStageSchema = z.object({
  stageName: z.string().trim().min(2).max(100),
  description: optionalText,
  displayOrder: z.number().int().positive(),
  expectedDurationHours: z.number().positive().optional().nullable(),
  isActive: z.boolean().optional(),
});

export const updateProductionStageSchema = z.object({
  stageName: z.string().trim().min(2).max(100).optional(),
  description: optionalText,
  displayOrder: z.number().int().positive().optional(),
  expectedDurationHours: z.number().positive().optional().nullable(),
  isActive: z.boolean().optional(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field must be provided.",
});

export const scheduleDressStagesSchema = z.object({
  stages: z.array(
    z.object({
      stageId: positiveId,
      scheduledStart: z.string().datetime().optional().nullable(),
      dueAt: z.string().datetime().optional().nullable(),
      notes: optionalText,
    }),
  ).min(1),
});

export const updateProductionStageStatusSchema = z.object({
  status: z.enum(["in_progress", "completed", "failed", "cancelled"]),
  notes: optionalText,
});

export const resolveProductionStageSchema = z.object({
  resolvingStageId: positiveId,
});

export const confirmOrderParamSchema = z.object({
  id: positiveId,
});