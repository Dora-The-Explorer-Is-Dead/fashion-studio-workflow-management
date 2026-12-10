import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { TableCard } from "@/components/shared/TableCard"
import { Input } from "@/components/ui/input"
import { useLoad, useRouteId } from "@/lib/data"
import { formatDate, formatOrderRef, toApiTimestamp } from "@/lib/format"
import { productionApi } from "@/services/resources"

/*
 * Choose the stages one dress needs. Route: /production/dresses/:dressId/schedule
 * Every design needs different work, so stages are picked per dress.
 */
export default function ScheduleStagesPage() {
  const dressId = useRouteId("dressId")!
  const page = useLoad(["production", "schedule", dressId], async () => {
    const [dress, stages] = await Promise.all([productionApi.dress(dressId), productionApi.stageCatalogue()])
    const scheduled = new Set(
      dress.stages.filter((stage) => stage.stageStatus !== "cancelled").map((stage) => stage.stageId),
    )
    return {
      dress,
      rows: stages
        .filter((stage) => stage.isActive && !scheduled.has(stage.stageId))
        .map(({ stageId, stageName }) => ({ stageId, stageName, start: stageId, due: stageId })),
    }
  })

  return (
    <QueryView query={page}>
      {({ dress, rows }) => (
        <FormScreen
          section="Production"
          title="Schedule stages"
          subtitle={`${dress.dressName} · ${formatOrderRef(dress.orderId)} · Due ${formatDate(dress.requiredDate)}`}
          submitLabel="Schedule"
          success="Stages scheduled"
          onSubmit={async (values) => {
            await productionApi.schedule(
              dressId,
              values.ids("stageId").map((stageId) => {
                const start = values.text(`start-${stageId}`)
                const due = values.text(`due-${stageId}`)
                return {
                  stageId,
                  scheduledStart: start && toApiTimestamp(start, "10:00"),
                  dueAt: due && toApiTimestamp(due, "18:00"),
                }
              }),
            )
            return `/production/dresses/${dressId}`
          }}
        >
          <TableCard
            title="Production stages"
            rows={rows}
            emptyMessage="Every stage is already scheduled"
            columns={[
              {
                key: "stageId",
                header: "Include",
                format: (value, row) => (
                  <input type="checkbox" name="stageId" value={value} aria-label={row.stageName} className="size-4 accent-primary" />
                ),
              },
              { key: "stageName", header: "Stage" },
              {
                key: "start",
                header: "Start",
                format: (value, row) => <Input type="date" name={`start-${value}`} aria-label={`${row.stageName} start`} />,
              },
              {
                key: "due",
                header: "Due",
                format: (value, row) => <Input type="date" name={`due-${value}`} aria-label={`${row.stageName} due`} />,
              },
            ]}
          />
          <RuleNote text="A stage past its due date marks the dress as delayed on the production board and the dashboard." />
        </FormScreen>
      )}
    </QueryView>
  )
}
