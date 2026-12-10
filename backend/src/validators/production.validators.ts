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
      scheduledStart: z.string().datetime({ offset: true }).optional().nullable(),
      dueAt: z.string().datetime({ offset: true }).optional().nullable(),
      notes: optionalText,
    }),
  ).min(1),
});

export const updateProductionStageStatusSchema = z.object({
  status: z.enum(["in_progress", "failed", "cancelled"]),
  notes: optionalText,
});

export const completeProductionStageSchema = z.object({
  resolvesStageId: positiveId.optional().nullable(),
});

export const assignmentQuerySchema = z.object({
  employeeId: positiveId.optional(),
  dressStageId: positiveId.optional(),
});

export const createAssignmentSchema = z.object({
  employeeId: positiveId,
  agreedPiecePayment: z.number().positive().optional().nullable(),
  notes: optionalText,
});

export const updateAssignmentStatusSchema = z.object({
  status: z.enum(["completed", "cancelled"]),
});
