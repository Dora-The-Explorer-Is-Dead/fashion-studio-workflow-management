import { z } from "zod";

const positiveId = z.coerce.number().int().positive();

export const deliveryQuerySchema = z.object({
  orderId: positiveId.optional(),
  status: z.enum(["pending", "ready", "dispatched", "delivered", "failed", "cancelled"]).optional(),
  method: z.enum(["pickup", "domestic", "international"]).optional(),
  health: z.string().trim().optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(50),
  offset: z.coerce.number().int().min(0).default(0),
}).refine((v) => !v.from || !v.to || v.from <= v.to, {
  message: "The start date must not be after the end date",
});

export const createDeliverySchema = z.object({
  orderId: positiveId,
  deliveryMethod: z.enum(["pickup", "domestic", "international"]),
  recipientName: z.string().trim().min(1).max(100),
  recipientPhone: z.string().trim().max(20).nullable().optional(),
  deliveryAddress: z.string().trim().nullable().optional(),
  courierName: z.string().trim().max(100).nullable().optional(),
  trackingNumber: z.string().trim().max(150).nullable().optional(),
  deliveryCharge: z.coerce.number().min(0).default(0),
  courierCost: z.coerce.number().min(0).nullable().optional(),
  scheduledDate: z.string().date().nullable().optional(),
  dressIds: z.array(positiveId).min(1),
  notes: z.string().trim().nullable().optional(),
}).superRefine((v, ctx) => {
  if (v.deliveryMethod !== "pickup" && !v.deliveryAddress) {
    ctx.addIssue({
      code: "custom",
      path: ["deliveryAddress"],
      message: "An address is required for courier deliveries",
    });
  }

  if (v.deliveryMethod === "pickup" && (v.courierName || v.trackingNumber)) {
    ctx.addIssue({
      code: "custom",
      path: ["courierName"],
      message: "Pickup deliveries cannot have courier details",
    });
  }

  if (new Set(v.dressIds).size !== v.dressIds.length) {
    ctx.addIssue({
      code: "custom",
      path: ["dressIds"],
      message: "A dress cannot be included more than once",
    });
  }
});

export const updateDeliverySchema = z.object({
  recipientName: z.string().trim().min(1).max(100).optional(),
  recipientPhone: z.string().trim().max(20).nullable().optional(),
  deliveryAddress: z.string().trim().nullable().optional(),
  courierName: z.string().trim().max(100).nullable().optional(),
  trackingNumber: z.string().trim().max(150).nullable().optional(),
  deliveryCharge: z.coerce.number().min(0).optional(),
  courierCost: z.coerce.number().min(0).nullable().optional(),
  scheduledDate: z.string().date().nullable().optional(),
  notes: z.string().trim().nullable().optional(),
}).refine((v) => Object.keys(v).length > 0, {
  message: "At least one field must be provided",
});

export const deliveryStatusSchema = z.object({
  status: z.enum(["ready", "dispatched", "delivered", "failed", "cancelled"]),
  courierName: z.string().trim().max(100).nullable().optional(),
  trackingNumber: z.string().trim().max(150).nullable().optional(),
  deliveryAddress: z.string().trim().nullable().optional(),
  courierCost: z.coerce.number().min(0).nullable().optional(),
  notes: z.string().trim().nullable().optional(),
});

export const deliveryIdParamSchema = z.object({
  id: positiveId,
});

export const deliveryItemParamSchema = z.object({
  id: positiveId,
  dressId: positiveId,
});
