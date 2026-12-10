import { z } from "zod";

const positiveId = z.coerce.number().int().positive();

export const payrollQuerySchema = z.object({
  employeeId: positiveId.optional(),
  status: z.enum(["draft", "approved", "paid", "cancelled"]).optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: "The start date must not be after the end date",
});

export const payrollSummaryQuerySchema = z.object({
  from: z.string().date().optional(),
  to: z.string().date().optional(),
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: "The start date must not be after the end date",
});

export const generatePayrollSchema = z.object({
  employeeId: positiveId,
  periodStart: z.string().date(),
  periodEnd: z.string().date(),
  deductions: z.coerce.number().min(0).default(0),
  notes: z.string().trim().nullable().optional(),
}).refine((value) => {
  const start = new Date(`${value.periodStart}T00:00:00Z`);
  const end = new Date(`${value.periodEnd}T00:00:00Z`);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) === 6;
}, {
  message: "Payroll must cover exactly seven consecutive days",
  path: ["periodEnd"],
});

export const generateAllPayrollSchema = z.object({
  periodStart: z.string().date(),
  periodEnd: z.string().date(),
}).refine((value) => {
  const start = new Date(`${value.periodStart}T00:00:00Z`);
  const end = new Date(`${value.periodEnd}T00:00:00Z`);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) === 6;
}, {
  message: "Payroll must cover exactly seven consecutive days",
  path: ["periodEnd"],
});

export const payrollStatusSchema = z.object({
  status: z.enum(["approved", "paid", "cancelled"]),
  notes: z.string().trim().nullable().optional(),
});

export const payrollIdParamSchema = z.object({
  id: positiveId,
});