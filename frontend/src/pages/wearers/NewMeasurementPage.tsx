import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { GARMENT_FIELDS, GARMENT_FIELD_NAMES } from "@/lib/form"
import { todayApiDate } from "@/lib/format"
import { wearersApi } from "@/services/resources"

/* Wireframe 13 — new body measurement. At least one value is required. */
export default function NewMeasurementPage() {
  const wearerId = useRouteId("wearerId")!
  const page = useLoad(["wearers", wearerId, "edit"], () => wearersApi.get(wearerId))

  return (
    <QueryView query={page}>
      {(wearer) => (
        <FormScreen
          section="Wearers"
          title="New measurement"
          subtitle={`${wearer.fullName} · Record a body measurement version`}
          submitLabel="Save measurements"
          success="Measurements saved"
          onSubmit={async (values) => {
            await wearersApi.addMeasurement(wearerId, {
              measurementDate: values.required("measurementDate"),
              ...values.numbers(GARMENT_FIELD_NAMES),
              notes: values.text("notes"),
            })
            return `/wearers/${wearerId}`
          }}
        >
          <FormCard
            fields={[
              { label: "Measurement date", name: "measurementDate", type: "date", value: todayApiDate(), required: true },
              ...GARMENT_FIELDS.map((field) => ({ ...field, type: "number" as const, min: 0.01, max: 9999.99, step: 0.01 })),
              { label: "Notes", name: "notes", type: "textarea" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
