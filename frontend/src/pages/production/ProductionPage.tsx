import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { formatDate, formatOrderRef } from "@/lib/format"
import { productionApi } from "@/services/resources"

/* Wireframe 19 — production board: view v_production_progress. */
export default function ProductionPage() {
  const page = useLoad(["production"], productionApi.board)

  return (
    <QueryView query={page}>
      {(dresses) => (
        <Screen section="Production" title="Production board" subtitle="Open a dress to schedule stages and track work">
          <TableCard
            title="Dress progress"
            rows={dresses}
            emptyMessage="Dresses appear here once their order is confirmed"
            columns={[
              { key: "dressName", header: "Dress" },
              { key: "orderId", header: "Order", format: formatOrderRef },
              { key: "customerName", header: "Customer" },
              {
                key: "progressPercentage",
                header: "Progress",
                format: (value, row) => `${Math.round(value)}% (${row.completedStages} of ${row.totalStages})`,
              },
              { key: "requiredDate", header: "Due", format: (value) => formatDate(value) },
              { key: "productionHealth", header: "Health", as: "status" },
            ]}
            rowLink={(row) => `/production/dresses/${row.dressId}`}
            filters={["productionHealth"]}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
