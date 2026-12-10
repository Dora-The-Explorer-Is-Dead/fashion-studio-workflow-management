import { useParams } from "react-router-dom"

import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { todayApiDate } from "@/lib/format"

/*
 * Wireframe 13 — new body measurement. Route: /wearers/:wearerId/measurements/new
 *
 * BACKEND: wearersApi.addMeasurement(wearerId, input)  ->  POST /api/wearers/:id/measurements
 *   Body (MeasurementInput):
 *     measurementDate  "YYYY-MM-DD"  optional; the server defaults to today
 *     chest, waist, hip, shoulder, sleeveLength, shirtLength
 *                      number | null, each > 0 and <= 9999.99
 *                      AT LEAST ONE must be provided
 *     notes            string | null
 *   Send empty inputs as null (not 0: zero fails the > 0 check).
 *   Roles: admin, manager or sales.
 *
 * UNIT: the schema does not define one. The sample values imply inches;
 * agree on it with the team and label the inputs.
 * Fixed here: measurement date and notes were missing.
 */
export default function NewMeasurementPage() {
  const { wearerId = "1" } = useParams()
  const measurement = { type: "number" as const, min: 0.01, max: 9999.99, step: 0.01 }

  return (
    <Screen
      section="Wearers"
      title="New measurement"
      subtitle="Record a body measurement version"
      actions={<ActionButton label="Save measurements" to={`/wearers/${wearerId}`} demoSave />}
    >
      <FormCard
        fields={[
          { label: "Measurement date", name: "measurementDate", type: "date", value: todayApiDate() },
          { label: "Chest", name: "chest", value: "36", ...measurement },
          { label: "Waist", name: "waist", value: "30", ...measurement },
          { label: "Hip", name: "hip", value: "38", ...measurement },
          { label: "Shoulder", name: "shoulder", value: "14", ...measurement },
          { label: "Sleeve length", name: "sleeveLength", value: "22", ...measurement },
          { label: "Shirt length", name: "shirtLength", value: "48", ...measurement },
          { label: "Notes", name: "notes", type: "textarea" },
        ]}
      />
    </Screen>
  )
}
