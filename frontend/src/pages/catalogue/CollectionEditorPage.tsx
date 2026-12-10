import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { collectionsApi } from "@/services/resources"

/* /catalogue/collections/new and /catalogue/collections/:collectionId/edit */
export default function CollectionEditorPage() {
  const collectionId = useRouteId("collectionId")
  const page = useLoad(["collections", collectionId, "edit"], async () =>
    collectionId ? collectionsApi.get(collectionId) : null,
  )

  return (
    <QueryView query={page}>
      {(collection) => (
        <FormScreen
          section="Catalogue"
          title={collection ? "Edit collection" : "New collection"}
          submitLabel="Save collection"
          success="Collection saved"
          onSubmit={async (values) => {
            const input = {
              collectionName: values.required("collectionName"),
              launchDate: values.text("launchDate"),
              description: values.text("description"),
            }
            const saved = collectionId ? await collectionsApi.update(collectionId, input) : await collectionsApi.create(input)
            return `/catalogue/collections/${saved.collectionId}`
          }}
        >
          <FormCard
            fields={[
              { label: "Collection name", name: "collectionName", value: collection?.collectionName, required: true, maxLength: 150, hint: "Must be unique" },
              { label: "Launch date", name: "launchDate", type: "date", value: collection?.launchDate ?? "" },
              { label: "Description", name: "description", type: "textarea", value: collection?.description ?? "" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
