import { z } from "zod";

const positiveId = z.coerce.number().int().positive();

export const materialQuerySchema = z.object({
  search: z.string().trim().optional(),
  category: z.string().trim().optional(),
  isActive: z.enum(["true", "false"]).optional(),
});

export const createMaterialSchema = z.object({
  materialName: z.string().trim().min(1).max(150),
  materialCode: z.string().trim().min(1).max(50),
  category: z.string().trim().min(1).max(100),
  colour: z.string().trim().max(100).nullable().optional(),
  unitOfMeasure: z.string().trim().min(1).max(30),
  reorderLevel: z.coerce.number().min(0).default(0),
  description: z.string().trim().nullable().optional(),
});

export const updateMaterialSchema = z.object({
  materialName: z.string().trim().min(1).max(150).optional(),
  category: z.string().trim().min(1).max(100).optional(),
  colour: z.string().trim().max(100).nullable().optional(),
  unitOfMeasure: z.string().trim().min(1).max(30).optional(),
  reorderLevel: z.coerce.number().min(0).optional(),
  description: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: "At least one field must be provided",
});

export const supplierQuerySchema = z.object({
  search: z.string().trim().optional(),
  isActive: z.enum(["true", "false"]).optional(),
});

export const createSupplierSchema = z.object({
  supplierName: z.string().trim().min(1).max(150),
  contactPerson: z.string().trim().max(100).nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  email: z.string().email().max(255).nullable().optional(),
  address: z.string().trim().nullable().optional(),
  notes: z.string().trim().nullable().optional(),
});

export const updateSupplierSchema = z.object({
  supplierName: z.string().trim().min(1).max(150).optional(),
  contactPerson: z.string().trim().max(100).nullable().optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  email: z.string().email().max(255).nullable().optional(),
  address: z.string().trim().nullable().optional(),
  notes: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0, {
  message: "At least one field must be provided",
});

export const inventoryQuerySchema = z.object({
  materialId: positiveId.optional(),
  transactionType: z.enum([
    "opening_stock",
    "purchase",
    "consumption",
    "production_return",
    "supplier_return",
    "wastage",
    "adjustment_in",
    "adjustment_out",
  ]).optional(),
  dressId: positiveId.optional(),
  from: z.string().date().optional(),
  to: z.string().date().optional(),
  limit: z.coerce.number().int().min(1).max(200).default(50),
  offset: z.coerce.number().int().min(0).default(0),
}).refine((value) => !value.from || !value.to || value.from <= value.to, {
  message: "The start date must not be after the end date",
});

export const createInventoryTransactionSchema = z.object({
  materialId: positiveId,
  supplierId: positiveId.nullable().optional(),
  dressId: positiveId.nullable().optional(),
  transactionType: z.enum([
    "opening_stock",
    "purchase",
    "consumption",
    "production_return",
    "supplier_return",
    "wastage",
    "adjustment_in",
    "adjustment_out",
  ]),
  quantity: z.coerce.number().positive(),
  unitCost: z.coerce.number().min(0).nullable().optional(),
  transactionDate: z.string().datetime().optional(),
  referenceNumber: z.string().trim().max(150).nullable().optional(),
  notes: z.string().trim().nullable().optional(),
}).superRefine((value, ctx) => {
  const supplierRequired = ["purchase", "supplier_return"].includes(value.transactionType);
  const dressRequired = ["consumption", "production_return"].includes(value.transactionType);

  if (supplierRequired && !value.supplierId) {
    ctx.addIssue({
      code: "custom",
      path: ["supplierId"],
      message: "A supplier is required for this transaction type",
    });
  }

  if (!supplierRequired && value.supplierId) {
    ctx.addIssue({
      code: "custom",
      path: ["supplierId"],
      message: "A supplier is only allowed for purchases and supplier returns",
    });
  }

  if (dressRequired && !value.dressId) {
    ctx.addIssue({
      code: "custom",
      path: ["dressId"],
      message: "A dress is required for this transaction type",
    });
  }

  if (
    !["consumption", "production_return", "wastage"].includes(value.transactionType)
    && value.dressId
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["dressId"],
      message: "A dress is not allowed for this transaction type",
    });
  }

  if (value.transactionType === "purchase" && value.unitCost == null) {
    ctx.addIssue({
      code: "custom",
      path: ["unitCost"],
      message: "Unit cost is required for purchases",
    });
  }
});

export const idParamSchema = z.object({
  id: positiveId,
});