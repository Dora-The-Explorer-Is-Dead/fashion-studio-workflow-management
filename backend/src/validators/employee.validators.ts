import { z } from "zod";

const positiveId = z.coerce.number().int().positive();
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const employeeIdParamSchema = z.object({
  id: positiveId,
});

export const attendanceIdParamSchema = z.object({
  id: positiveId,
});

export const employeeQuerySchema = z.object({
  search: z.string().trim().optional(),
  isActive: z.enum(["true", "false"]).optional(),
  compensationType: z.enum(["wage", "piece_rate"]).optional(),
});

export const createEmployeeSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().max(2000).optional().nullable(),
  jobTitle: z.string().trim().min(2).max(100),
  compensationType: z.enum(["wage", "piece_rate"]),
  hireDate: date.optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
  weeklyWage: z.number().positive().optional(),
  overtimeHourlyRate: z.number().min(0).optional(),
}).superRefine((data, ctx) => {
  if (data.compensationType === "wage" && data.weeklyWage === undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["weeklyWage"],
      message: "Weekly wage is required for wage-based employees.",
    });
  }

  if (data.compensationType === "piece_rate" && data.weeklyWage !== undefined) {
    ctx.addIssue({
      code: "custom",
      path: ["weeklyWage"],
      message: "Weekly wage is only used for wage-based employees.",
    });
  }
});

export const updateEmployeeSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().max(20).optional().nullable(),
  address: z.string().trim().max(2000).optional().nullable(),
  jobTitle: z.string().trim().min(2).max(100).optional(),
  isActive: z.boolean().optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
}).refine((data) => Object.keys(data).length > 0, {
  message: "At least one field must be provided.",
});

export const createCompensationSchema = z.object({
  weeklyWage: z.number().positive(),
  overtimeHourlyRate: z.number().min(0).default(0),
  effectiveFrom: date,
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const attendanceQuerySchema = z.object({
  employeeId: positiveId.optional(),
  dateFrom: date.optional(),
  dateTo: date.optional(),
  status: z.enum(["present", "absent", "leave", "holiday"]).optional(),
});

export const createAttendanceSchema = z.object({
  employeeId: positiveId,
  attendanceDate: date.optional(),
  status: z.enum(["present", "absent", "leave", "holiday"]).default("present"),
  checkIn: z.string().datetime({ offset: true }).optional().nullable(),
  checkOut: z.string().datetime({ offset: true }).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
}).superRefine((data, ctx) => {
  if (data.status === "present" && !data.checkIn) {
    ctx.addIssue({
      code: "custom",
      path: ["checkIn"],
      message: "Check-in time is required for present attendance.",
    });
  }

  if (data.status !== "present" && data.checkIn) {
    ctx.addIssue({
      code: "custom",
      path: ["checkIn"],
      message: "Check-in is only allowed for present attendance.",
    });
  }
});

export const checkOutSchema = z.object({
  checkOut: z.string().datetime({ offset: true }),
});

/** Full correction of one record. The CHECK constraints validate the times. */
export const updateAttendanceSchema = z.object({
  status: z.enum(["present", "absent", "leave", "holiday"]),
  checkIn: z.string().datetime({ offset: true }).nullable(),
  checkOut: z.string().datetime({ offset: true }).nullable(),
  notes: z.string().trim().max(2000).nullable(),
});
