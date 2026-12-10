import { z } from "zod";

const id = z.coerce.number().int().positive();

const pagination = z.object({
  limit: z.coerce.number().int().min(1).max(500).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const idParamSchema = z.object({ id });

export const orderQuerySchema = pagination.extend({
  customerId: id.optional(),
  status: z.enum([
    "draft",
    "confirmed",
    "in_production",
    "completed",
    "cancelled",
  ]).optional(),
});

export const createOrderSchema = z.object({
  customerId: id,
  requiredDate: z.iso.date().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

// Blank reasons are left for sp_cancel_order to reject.
export const cancelOrderSchema = z.object({
  reason: z.string().max(2000).default(""),
});

export const dressQuerySchema = pagination.extend({
  orderId: id.optional(),
  wearerId: id.optional(),
  status: z.enum([
    "pending",
    "in_production",
    "completed",
    "cancelled",
  ]).optional(),
});

export const createDressSchema = z.object({
  orderId: id,
  wearerId: id,
  articleId: id.optional().nullable(),
  sizeChartSizeId: id.optional().nullable(),
  measurementId: id.optional().nullable(),
  dressName: z.string().trim().min(1).max(150),
  sizingType: z.enum(["standard", "custom"]),
  agreedPrice: z.coerce.number().min(0),
  requiredDate: z.iso.date().optional().nullable(),
  designNotes: z.string().trim().optional().nullable(),
  // Custom sizing: stored with the dress in one transaction. Standard sizes
  // are copied from the chart by sp_confirm_order.
  garmentMeasurements: z.record(z.string(), z.number()).optional().nullable(),
  garmentNotes: z.string().trim().optional().nullable(),
}).superRefine((value, ctx) => {
  if (value.sizingType === "standard" && !value.sizeChartSizeId) {
    ctx.addIssue({
      code: "custom",
      path: ["sizeChartSizeId"],
      message: "A standard size must be selected for standard sizing.",
    });
  }

  if (value.sizingType === "custom" && value.sizeChartSizeId) {
    ctx.addIssue({
      code: "custom",
      path: ["sizeChartSizeId"],
      message: "Custom sizing cannot use a standard chart size.",
    });
  }
});

export const createDressMeasurementSchema = z.object({
  sizeLabel: z.string().trim().max(50).optional().nullable(),
  sourceChartName: z.string().trim().max(150).optional().nullable(),
  measurements: z.record(z.string(), z.unknown())
    .refine((value) => Object.keys(value).length > 0, {
      message: "At least one measurement is required.",
    }),
  notes: z.string().trim().optional().nullable(),
});

export const paymentQuerySchema = pagination.extend({
  orderId: id.optional(),
});

export const createPaymentSchema = z.object({
  orderId: id,
  amount: z.coerce.number().positive(),
  paymentMethod: z.enum([
    "cash",
    "bank_transfer",
    "card",
    "other",
  ]),
  transactionReference: z.string().trim().max(150).optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export type OrderQuery = z.infer<typeof orderQuerySchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type DressQuery = z.infer<typeof dressQuerySchema>;
export type CreateDressInput = z.infer<typeof createDressSchema>;
export type CreateDressMeasurementInput =
  z.infer<typeof createDressMeasurementSchema>;
export type PaymentQuery = z.infer<typeof paymentQuerySchema>;
export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;