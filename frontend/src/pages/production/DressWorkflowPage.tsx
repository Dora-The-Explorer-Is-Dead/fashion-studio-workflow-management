import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatDate, formatOrderRef } from "@/lib/format"
import { dressProgress, stages } from "@/services/mock/production"

/*
 * Wireframe 20 — dress workflow. Route: /production/dresses/:dressId
 *
 * BACKEND:
 *   Dress header: EXISTING endpoint dressesApi.get(dressId) -> GET /api/dresses/:id
 *   Stage timeline: NO ENDPOINT YET. Expected GET /api/dresses/:id/stages
 *     returning DressStage[] with the assignee's name joined in.
 *   Starting production: procedure sp_start_production(dress_id).
 *
 * Stage rows link by dressStageId (one stage of THIS dress), not the
 * catalogue stageId. A failed stage is retried by ADDING a new row; the
 * failed row's resolvedByStageId points to it, which is how "(retry)" is shown.
 */
export default function DressWorkflowPage() {
  const dress = dressProgress[0]
  const retryIds = new Set(stages.map((stage) => stage.resolvedByStageId).filter((id) => id !== null))

  return (
    <Screen
      section="Production"
      title="Dress workflow"
      subtitle={`${dress.dressName} · ${formatOrderRef(dress.orderId)}`}
      actions={<ActionButton label="Add stage" />}
    >
      <TableCard
        title="Stage timeline"
        rows={stages}
        columns={[
          {
            key: "stageName",
            header: "Stage",
            format: (value, row) => (retryIds.has(row.dressStageId) ? `${value} (retry)` : value),
          },
          { key: "stageStatus", header: "Status", as: "status" },
          { key: "assigneeName", header: "Assigned to", format: (value) => value ?? "—" },
          { key: "dueAt", header: "Due", format: (value) => formatDate(value, { withYear: false }) },
        ]}
        rowLink={(row) =>
          row.stageStatus === "failed"
            ? `/production/stages/${row.dressStageId}/rework`
            : `/production/stages/${row.dressStageId}`
        }
      />
    </Screen>
  )
}
