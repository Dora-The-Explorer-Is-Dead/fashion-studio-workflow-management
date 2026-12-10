import { DetailList } from "@/components/shared/DetailList"
import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { STAGE_STATUS_LABELS } from "@/lib/enums"
import { addDays, formatDateTime, toApiTimestamp, todayApiDate } from "@/lib/format"
import { productionApi } from "@/services/resources"

/*
 * Wireframe 24 — quality control and rework. Route: /production/stages/:dressStageId/rework
 * The failed attempt stays on record. The same stage is scheduled again, with
 * corrective work before it if needed; completing the retry resolves the failure.
 */
export default function ReworkPage() {
  const dressStageId = useRouteId("dressStageId")!
  const page = useLoad(["production", "rework", dressStageId], async () => {
    const [stage, stages] = await Promise.all([productionApi.stage(dressStageId), productionApi.stageCatalogue()])
    return { stage, stages }
  })

  return (
    <QueryView query={page}>
      {({ stage, stages }) => (
        <FormScreen
          section="Production"
          title="Quality control and rework"
          subtitle={`${stage.stageName} · ${stage.dressName} · ${STAGE_STATUS_LABELS[stage.stageStatus]}`}
          submitLabel="Schedule retry"
          success="Rework scheduled"
          onSubmit={async (values) => {
            const dueAt = toApiTimestamp(values.required("dueAt"), "18:00")
            const notes = values.text("notes")
            const corrective = values.number("correctiveStageId")
            await productionApi.schedule(stage.dressId, [
              ...(corrective ? [{ stageId: corrective, dueAt, notes }] : []),
              { stageId: stage.stageId, dueAt, notes },
            ])
            return `/production/dresses/${stage.dressId}`
          }}
        >
          <DetailList
            items={[
              { label: "Failed", value: formatDateTime(stage.completedAt) },
              { label: "Failure notes", value: stage.notes ?? "—" },
            ]}
          />
          <FormCard
            fields={[
              { label: "Retry stage", value: stage.stageName, disabled: true, hint: "A failure is resolved by the same stage" },
              {
                label: "Corrective work first (optional)",
                name: "correctiveStageId",
                type: "select",
                options: [
                  { value: "", label: "None" },
                  ...stages
                    .filter((item) => item.isActive && item.stageId !== stage.stageId)
                    .map((item) => ({ value: String(item.stageId), label: item.stageName })),
                ],
              },
              { label: "Due date", name: "dueAt", type: "date", value: addDays(todayApiDate(), 1), required: true },
              { label: "Instructions", name: "notes", type: "textarea", value: stage.notes ?? "" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
