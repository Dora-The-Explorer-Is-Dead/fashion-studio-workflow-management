import { z } from "zod";

const idSchema = z.coerce.number().int().positive();

const paginationSchema = z.object({
  q: z.string().trim().optional(),
  limit: z.coerce.number().int().min(1).max(500).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});

export const collectionQuerySchema = paginationSchema;

export const createCollectionSchema = z.object({
  collectionName: z.string().trim().min(1).max(150),
  launchDate: z.iso.date().optional().nullable(),
  description: z.string().trim().optional().nullable(),
});

export const updateCollectionSchema = createCollectionSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export const articleQuerySchema = paginationSchema.extend({
  collectionId: idSchema.optional(),
  sizeChartId: idSchema.optional(),
  active: z.enum(["true", "false"]).optional(),
});

export const createArticleSchema = z.object({
  collectionId: idSchema,
  sizeChartId: idSchema,
  articleName: z.string().trim().min(1).max(150),
  sku: z.string().trim().min(1).max(50),
  description: z.string().trim().optional().nullable(),
  basePrice: z.coerce.number().min(0).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const updateArticleSchema = createArticleSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided.",
  });

export const sizeChartQuerySchema = paginationSchema.extend({
  active: z.enum(["true", "false"]).optional(),
});

export const createSizeChartSchema = z.object({
  chartName: z.string().trim().min(1).max(150),
  isStandard: z.boolean().optional(),
});

export const updateSizeChartSchema = z.object({
  isActive: z.boolean(),
});

export const createChartSizeSchema = z.object({
  sizeLabel: z.string().trim().min(1).max(50),
  measurements: z.record(z.string(), z.number().positive()).default({}),
});

export const chartSizeParamSchema = z.object({
  id: idSchema,
  sizeId: idSchema,
});

export const idParamSchema = z.object({
  id: idSchema,
});

export type CollectionQuery = z.infer<typeof collectionQuerySchema>;
export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
export type ArticleQuery = z.infer<typeof articleQuerySchema>;
export type CreateArticleInput = z.infer<typeof createArticleSchema>;
export type UpdateArticleInput = z.infer<typeof updateArticleSchema>;
export type SizeChartQuery = z.infer<typeof sizeChartQuerySchema>;
export type CreateSizeChartInput = z.infer<typeof createSizeChartSchema>;
export type UpdateSizeChartInput = z.infer<typeof updateSizeChartSchema>;
export type CreateChartSizeInput = z.infer<typeof createChartSizeSchema>;