import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"

/*
 * Wireframe 24 — quality control and rework. Route: /production/stages/:dressStageId/rework
 *
 * BACKEND: NO ENDPOINT YET. A retry is a NEW dress_production_stage row for
 * the chosen catalogue stage; when it completes, call
 * sp_complete_production_stage(new_id, failed_id) so the failed row's
 * resolvedByStageId points at it.
 * Body: dressId, stageId (catalogue id from production_stage, seeded by
 * seed.sql), dueAt, notes.
 * dueAt is TIMESTAMPTZ but the input is a date: send an explicit time, e.g.
 * toApiTimestamp(date, "18:00") in lib/format.
 */
export default function ReworkPage() {
  return (
    <Screen
      section="Production"
      title="Quality control and rework"
      subtitle="Quality Control · Failed"
      actions={<ActionButton label="Schedule retry" to="/production/dresses/1" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Failure notes", name: "notes", value: "Finishing defects" },
          {
            label: "Retry stage",
            name: "stageId",
            type: "select",
            required: true,
            // Catalogue ids as created by seed.sql (identity order).
            options: [
              { value: "11", label: "Quality Control" },
              { value: "9", label: "Stitching" },
              { value: "4", label: "Cutting" },
            ],
          },
          { label: "Due date", name: "dueAt", type: "date", value: "2026-12-11", required: true },
        ]}
      />
    </Screen>
  )
}
