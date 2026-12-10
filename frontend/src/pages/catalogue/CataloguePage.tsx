import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { formatDate } from "@/lib/format"
import { collectionsApi } from "@/services/resources"

/* Wireframe 14 — collections. */
export default function CataloguePage() {
  const page = useLoad(["collections"], collectionsApi.list)

  return (
    <QueryView query={page}>
      {(collections) => (
        <Screen
          section="Catalogue"
          title="Collections"
          subtitle="Manage seasonal collections"
          actions={<ActionButton label="New collection" to="/catalogue/collections/new" />}
        >
          <TableCard
            title="Collections"
            rows={collections}
            columns={[
              { key: "collectionName", header: "Collection" },
              { key: "launchDate", header: "Launch date", format: (value) => formatDate(value) },
              { key: "articleCount", header: "Articles" },
            ]}
            rowLink={(row) => `/catalogue/collections/${row.collectionId}`}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
