import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatDate, formatOrderRef } from "@/lib/format"
import { dressProgress } from "@/services/mock/production"

/*
 * Wireframe 19 — production board.
 *
 * BACKEND: NO ENDPOINT YET. Expected: GET /api/production/progress returning
 * rows of view v_production_progress (DressProgress in services/types.ts).
 * progressPercentage and productionHealth are computed by the view; display
 * them, don't recompute. Health values: on_track, not_scheduled,
 * stage_delayed, overdue, rework_required, completed, cancelled.
 */
export default function ProductionPage() {
  return (
    <Screen
      section="Production"
      title="Production board"
      subtitle="Track dress workflows and exceptions"
      actions={<ActionButton label="Schedule stage" />}
    >
      <TableCard
        title="Dress progress"
        rows={dressProgress}
        columns={[
          { key: "dressName", header: "Dress" },
          { key: "orderId", header: "Order", format: formatOrderRef },
          { key: "progressPercentage", header: "Progress", format: (value) => `${value}%` },
          { key: "requiredDate", header: "Due", format: (value) => formatDate(value, { withYear: false }) },
          { key: "productionHealth", header: "Health", as: "status" },
        ]}
        rowLink={(row) => `/production/dresses/${row.dressId}`}
        searchable
      />
    </Screen>
  )
}
