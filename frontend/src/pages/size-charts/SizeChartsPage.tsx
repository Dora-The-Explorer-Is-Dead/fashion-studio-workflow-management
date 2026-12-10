import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { charts } from "@/services/mock/sizeCharts"

/*
 * Wireframe 17 — size charts.
 *
 * BACKEND: sizeChartsApi.list({ q, active })  ->  GET /api/size-charts   (NOT wrapped)
 *   Standard charts sort first. The list does NOT include sizes.
 *
 * GAP: "Sizes" uses sizeCount, an extra mock field; needs a COUNT join.
 * isActive is a boolean; it is shown here as Active / Inactive text.
 */
export default function SizeChartsPage() {
  return (
    <Screen
      section="Size charts"
      title="Size charts"
      subtitle="Standard and reusable custom sizing"
      actions={<ActionButton label="New chart" to="/size-charts/new" />}
    >
      <TableCard
        title="Charts"
        rows={charts}
        columns={[
          { key: "chartName", header: "Name" },
          { key: "isStandard", header: "Type", format: (value) => (value ? "Standard" : "Custom") },
          { key: "sizeCount", header: "Sizes" },
          { key: "isActive", header: "Status", format: (value) => (value ? "Active" : "Inactive") },
        ]}
        rowLink={(row) => `/size-charts/${row.sizeChartId}`}
        searchable
      />
    </Screen>
  )
}
