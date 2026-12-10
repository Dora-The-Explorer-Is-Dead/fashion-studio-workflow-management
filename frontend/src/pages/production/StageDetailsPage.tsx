import { ActionButton, CommandButton } from "@/components/shared/ActionButton"
import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { DetailList } from "@/components/shared/DetailList"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { COMPENSATION_TYPE_LABELS, STAGE_STATUS_LABELS } from "@/lib/enums"
import { formatAmount, formatDate, formatDateTime, formatOrderRef } from "@/lib/format"
import { useCan } from "@/lib/session"
import { productionApi } from "@/services/resources"

/*
 * Wireframe 21 — stage details. Route: /production/stages/:dressStageId
 * The stage trigger stamps the times and refuses to finish a stage while
 * assignments or work sessions are open.
 */
export default function StageDetailsPage() {
  const dressStageId = useRouteId("dressStageId")!
  const can = useCan()
  const action = useAction()
  const page = useLoad(["production", "stage", dressStageId], () => productionApi.stage(dressStageId))

  return (
    <QueryView query={page}>
      {(stage) => (
        <Screen
          section="Production"
          title={`${stage.stageName}${stage.resolvesStageId ? " (retry)" : ""}`}
          subtitle={`${stage.dressName} · ${formatOrderRef(stage.orderId)} · ${STAGE_STATUS_LABELS[stage.stageStatus]}`}
          actions={
            <>
              <ActionButton label="Dress workflow" to={`/production/dresses/${stage.dressId}`} variant="outline" />
              {can("production") && ["pending", "in_progress"].includes(stage.stageStatus) && (
                <ActionButton label="Assign employee" to={`/production/stages/${dressStageId}/assign`} variant="outline" />
              )}
              {can("production") && stage.stageStatus === "pending" && (
                <>
                  <ConfirmButton
                    label="Cancel stage"
                    title={`Cancel ${stage.stageName}?`}
                    description="The stage no longer counts toward this dress. Cancel its assignments first."
                    disabled={action.busy}
                    onConfirm={() =>
                      action.run(() => productionApi.setStageStatus(dressStageId, "cancelled"), { success: "Stage cancelled" })
                    }
                  />
                  <CommandButton
                    disabled={action.busy}
                    onClick={() =>
                      action.run(() => productionApi.setStageStatus(dressStageId, "in_progress"), { success: "Stage started" })
                    }
                  >
                    Start stage
                  </CommandButton>
                </>
              )}
              {can("production") && stage.stageStatus === "in_progress" && (
                <>
                  <ConfirmButton
                    label="Mark failed"
                    title={`Mark ${stage.stageName} as failed?`}
                    description="The dress needs rework: schedule another attempt afterwards."
                    reason="What went wrong?"
                    disabled={action.busy}
                    onConfirm={(reason) =>
                      action.run(() => productionApi.setStageStatus(dressStageId, "failed", reason), {
                        success: "Stage marked as failed",
                      })
                    }
                  />
                  <CommandButton
                    disabled={action.busy}
                    onClick={() => action.run(() => productionApi.completeStage(dressStageId, stage.resolvesStageId))}
                  >
                    Complete stage
                  </CommandButton>
                </>
              )}
              {can("production") && stage.stageStatus === "failed" && !stage.retryStageId && (
                <ActionButton label="Schedule retry" to={`/production/stages/${dressStageId}/rework`} />
              )}
            </>
          }
        >
          <DetailList
            items={[
              { label: "Scheduled start", value: formatDate(stage.scheduledStart) },
              { label: "Due date", value: formatDate(stage.dueAt) },
              { label: "Notes", value: stage.notes ?? "—" },
              { label: "Started", value: formatDateTime(stage.startedAt) },
              { label: "Finished", value: formatDateTime(stage.completedAt) },
              ...(stage.stageStatus === "failed"
                ? [{ label: "Resolved", value: stage.resolvedByStageId ? "Yes, by a later attempt" : "Not yet" }]
                : []),
            ]}
          />
          <TableCard
            title="Assignments"
            rows={stage.assignments}
            emptyMessage="Nobody is assigned yet"
            columns={[
              { key: "employeeName", header: "Employee" },
              { key: "compensationType", header: "Pay type", format: (value) => COMPENSATION_TYPE_LABELS[value] },
              { key: "assignmentStatus", header: "Status", as: "status" },
              { key: "agreedPiecePayment", header: "Piece fee", format: (value) => (value === null ? "—" : formatAmount(value)) },
            ]}
            rowLink={(row) => `/production/assignments/${row.assignmentId}`}
          />
          <RuleNote text="Complete or cancel assignments and close work sessions before finalizing a stage." />
        </Screen>
      )}
    </QueryView>
  )
}
