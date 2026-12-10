import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { charts, sizes } from "@/services/mock/sizeCharts"

/*
 * Wireframe 18 — chart editor. Routes: /size-charts/new and /size-charts/:chartId
 *
 * BACKEND:
 *   Load:      sizeChartsApi.get(chartId)  ->  GET /api/size-charts/:id  (chart + sizes)
 *   Create:    sizeChartsApi.create({ chartName, isStandard? })
 *   Add size:  sizeChartsApi.addSize(chartId, { sizeLabel, measurements })
 *              -> POST /api/size-charts/:id/sizes   (409 if the chart is inactive)
 *   Activate:  sizeChartsApi.setActive(chartId, { isActive })  (admin or manager only)
 *
 * BACKEND GAP — the matrix cannot be EDITED. The API can only append new sizes;
 * there is no endpoint to rename a chart or change/delete an existing size.
 * "Save chart" can therefore only send rows that are new. Editing existing
 * values needs a PATCH /size-charts/:id/sizes/:sizeId on the backend.
 *
 * Each size's `measurements` is JSONB nested in the response; it is flattened
 * into columns below. Keys match the body Measurement fields (the old sample
 * used "length"; it is now "shirtLength" so values copy into garment measurements).
 */
export default function ChartEditorPage() {
  const chart = charts[0]
  const rows = sizes.map(({ sizeChartSizeId, sizeLabel, measurements }) => ({
    sizeChartSizeId,
    sizeLabel,
    chest: measurements.chest,
    waist: measurements.waist,
    hip: measurements.hip,
    shirtLength: measurements.shirtLength,
  }))

  return (
    <Screen
      section="Size charts"
      title="Chart editor"
      subtitle={`${chart.chartName} · ${rows[0]?.sizeLabel} to ${rows.at(-1)?.sizeLabel}`}
      actions={<ActionButton label="Save chart" to="/size-charts" demoSave />}
    >
      <TableCard
        title="Measurements matrix"
        rows={rows}
        columns={[
          { key: "sizeLabel", header: "Size" },
          { key: "chest", header: "Chest" },
          { key: "waist", header: "Waist" },
          { key: "hip", header: "Hip" },
          { key: "shirtLength", header: "Length" },
        ]}
      />
    </Screen>
  )
}
