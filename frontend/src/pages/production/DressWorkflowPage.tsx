import { ActionButton, CommandButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { TableCard } from "@/components/shared/TableCard"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { PRODUCTION_HEALTH_LABELS } from "@/lib/enums"
import { formatAmount, formatDate, formatDateTime, formatMoney, formatOrderRef } from "@/lib/format"
import { useCan } from "@/lib/session"
import { productionApi } from "@/services/resources"

/*
 * Wireframe 20 — dress workflow. Route: /production/dresses/:dressId
 * sp_start_production starts the dress. The dress and then the order complete
 * by themselves when the last stage is done (sp_complete_production_stage).
 */
export default function DressWorkflowPage() {
  const dressId = useRouteId("dressId")!
  const can = useCan()
  const action = useAction()
  const page = useLoad(["production", "dress", dressId], () => productionApi.dress(dressId))

  return (
    <QueryView query={page}>
      {(dress) => (
        <Screen
          section="Production"
          title="Dress workflow"
          subtitle={`${dress.dressName} · ${formatOrderRef(dress.orderId)} · For ${dress.wearerName} · Due ${formatDate(dress.requiredDate)}`}
          actions={
            can("production") && (
              <>
                {["pending", "in_production"].includes(dress.dressStatus) && (
                  <ActionButton
                    label="Schedule stages"
                    to={`/production/dresses/${dressId}/schedule`}
                    variant={dress.totalStages === 0 ? "default" : "outline"}
                  />
                )}
                {dress.dressStatus === "pending" && dress.totalStages > 0 && (
                  <CommandButton disabled={action.busy} onClick={() => action.run(() => productionApi.start(dressId))}>
                    Start production
                  </CommandButton>
                )}
              </>
            )
          }
        >
          <StatCards
            items={[
              { label: "Progress", value: `${Math.round(dress.progressPercentage)}%` },
              { label: "Health", value: PRODUCTION_HEALTH_LABELS[dress.productionHealth] },
              { label: "Labour", value: `${formatAmount(dress.labourCost.totalLabourHours)} h` },
              { label: "Piece payments", value: formatMoney(dress.labourCost.committedPieceCost) },
              {
                label: "Material cost",
                value:
                  dress.materialCost.totalMaterialCost === null
                    ? "Incomplete"
                    : formatMoney(dress.materialCost.totalMaterialCost),
              },
            ]}
          />
          <TableCard
            title="Stage timeline"
            rows={dress.stages}
            emptyMessage="No stages scheduled yet"
            columns={[
              { key: "stageName", header: "Stage", format: (value, row) => (row.isRetry ? `${value} (retry)` : value) },
              { key: "stageStatus", header: "Status", as: "status" },
              { key: "assigneeNames", header: "Assigned to" },
              { key: "dueAt", header: "Due", format: (value) => formatDate(value) },
              { key: "completedAt", header: "Finished", format: formatDateTime },
            ]}
            rowLink={(row) => `/production/stages/${row.dressStageId}`}
          />
        </Screen>
      )}
    </QueryView>
  )
}
