import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { activeStatus } from "@/lib/enums"
import { sizeChartsApi } from "@/services/resources"

/* Wireframe 17 — size charts. */
export default function SizeChartsPage() {
  const page = useLoad(["size-charts"], sizeChartsApi.list)

  return (
    <QueryView query={page}>
      {(charts) => (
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
              { key: "isActive", header: "Status", format: (value) => <StatusBadge status={activeStatus(value)} /> },
            ]}
            rowLink={(row) => `/size-charts/${row.sizeChartId}`}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
