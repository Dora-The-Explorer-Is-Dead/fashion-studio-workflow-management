import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { wearersApi } from "@/services/resources"

/* /wearers/new and /wearers/:wearerId/edit */
export default function WearerEditorPage() {
  const wearerId = useRouteId("wearerId")
  const page = useLoad(["wearers", wearerId, "edit"], async () => (wearerId ? wearersApi.get(wearerId) : null))

  return (
    <QueryView query={page}>
      {(wearer) => (
        <FormScreen
          section="Wearers"
          title={wearer ? "Edit wearer" : "Add wearer"}
          subtitle="The person the garment is made for"
          submitLabel="Save wearer"
          success="Wearer saved"
          onSubmit={async (values) => {
            const input = { fullName: values.required("fullName"), notes: values.text("notes") }
            const saved = wearerId ? await wearersApi.update(wearerId, input) : await wearersApi.create(input)
            return `/wearers/${saved.wearerId}`
          }}
        >
          <FormCard
            fields={[
              { label: "Full name", name: "fullName", value: wearer?.fullName, required: true, minLength: 2, maxLength: 100 },
              { label: "Notes", name: "notes", type: "textarea", value: wearer?.notes ?? "" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
