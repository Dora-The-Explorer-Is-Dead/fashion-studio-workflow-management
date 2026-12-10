import { ActionButton } from "@/components/shared/ActionButton"
import { DetailList } from "@/components/shared/DetailList"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { COMPENSATION_TYPE_LABELS } from "@/lib/enums"
import { formatAmount, formatDate } from "@/lib/format"
import { assignments, stages } from "@/services/mock/production"

/*
 * Wireframe 21 — stage details. Route: /production/stages/:dressStageId
 *
 * BACKEND: NO ENDPOINT YET.
 *   Load:     GET /api/dress-stages/:dressStageId (+ its assignments)
 *   Complete: procedure sp_complete_production_stage(dress_stage_id, resolves_stage_id)
 *             — pass resolves_stage_id when this stage is the retry of a failed one.
 * scheduledStart / dueAt are TIMESTAMPTZ; due must be >= scheduled start.
 */
export default function StageDetailsPage() {
  const stage = stages[1]

  return (
    <Screen
      section="Production"
      title="Stage details"
      subtitle="Stitching · In progress"
      actions={
        <>
          <ActionButton label="Assign employee" to={`/production/stages/${stage.dressStageId}/assign`} variant="outline" />
          <ActionButton label="Complete stage" to={`/production/dresses/${stage.dressId}`} demoSave />
        </>
      }
    >
      <DetailList
        items={[
          { label: "Scheduled start", value: formatDate(stage.scheduledStart) },
          { label: "Due date", value: formatDate(stage.dueAt) },
          { label: "Notes", value: stage.notes ?? "—" },
        ]}
      />
      <TableCard
        title="Assignments"
        rows={assignments}
        columns={[
          { key: "employeeName", header: "Employee" },
          { key: "compensationType", header: "Pay type", format: (value) => COMPENSATION_TYPE_LABELS[value] },
          { key: "assignmentStatus", header: "Status", as: "status" },
          { key: "agreedPiecePayment", header: "Piece fee", format: (value) => (value === null ? "—" : formatAmount(value)) },
        ]}
        rowLink={() => "/production/sessions/1"}
      />
    </Screen>
  )
}
