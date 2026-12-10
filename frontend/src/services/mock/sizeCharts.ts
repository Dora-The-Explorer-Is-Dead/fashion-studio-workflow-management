/**
 * Sample data shaped EXACTLY like the API response.
 *
 * Live replacement (NOT wrapped):
 *   sizeChartsApi.list()           GET /api/size-charts      -> SizeChart[]   (no sizes)
 *   sizeChartsApi.get(sizeChartId) GET /api/size-charts/:id  -> SizeChartDetail (with sizes)
 *
 * What the API can and cannot do to a chart (matters for the chart editor):
 *   can:    create a chart, toggle isActive, ADD a size (POST /:id/sizes)
 *   cannot: rename a chart, edit or delete an existing size
 * The seed creates "Studio Standard" with sizes XS-XL and EMPTY measurements.
 */
import type { SizeChart, SizeChartSize } from "@/services/types"

/**
 * EXTRA FIELD, NOT RETURNED BY THE API: sizeCount.
 * The list endpoint does not include sizes. Needs a COUNT join, or drop it.
 */
export type SizeChartRow = SizeChart & { sizeCount: number }

export const charts: SizeChartRow[] = [
  {
    sizeChartId: 1,
    chartName: "Studio Standard",
    isStandard: true,
    isActive: true,
    createdAt: "2026-11-01T05:00:00.000Z",
    sizeCount: 5,
  },
  {
    sizeChartId: 2,
    chartName: "Custom Formal",
    isStandard: false,
    isActive: true,
    createdAt: "2026-11-10T05:00:00.000Z",
    sizeCount: 3,
  },
]

/**
 * Sizes of chart 1, as in GET /size-charts/1 -> data.sizes.
 * `measurements` is free-form JSONB. Keys deliberately match the body
 * Measurement fields (chest, waist, hip, shirtLength...) so a standard size
 * can be copied straight into a dress's garment measurement.
 */
export const sizes: SizeChartSize[] = [
  { sizeChartSizeId: 1, sizeChartId: 1, sizeLabel: "XS", measurements: { chest: 32, waist: 26, hip: 34, shirtLength: 46 } },
  { sizeChartSizeId: 2, sizeChartId: 1, sizeLabel: "S", measurements: { chest: 34, waist: 28, hip: 36, shirtLength: 47 } },
  { sizeChartSizeId: 3, sizeChartId: 1, sizeLabel: "M", measurements: { chest: 36, waist: 30, hip: 38, shirtLength: 48 } },
  { sizeChartSizeId: 4, sizeChartId: 1, sizeLabel: "L", measurements: { chest: 38, waist: 32, hip: 40, shirtLength: 49 } },
  { sizeChartSizeId: 5, sizeChartId: 1, sizeLabel: "XL", measurements: { chest: 40, waist: 34, hip: 42, shirtLength: 50 } },
]
