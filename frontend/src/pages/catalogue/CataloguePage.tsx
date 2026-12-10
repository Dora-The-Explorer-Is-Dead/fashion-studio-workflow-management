import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatDate } from "@/lib/format"
import { collections } from "@/services/mock/catalogue"

/*
 * Wireframe 14 — collections.
 *
 * BACKEND: collectionsApi.list({ q })  ->  GET /api/collections?q=   (NOT wrapped)
 *
 * GAPS:
 *   - "Articles" uses articleCount, an extra mock field; the API has no count.
 *   - "New collection" has no screen. The backend supports
 *     collectionsApi.create({ collectionName, launchDate?, description? }).
 *     collectionName is UNIQUE; a duplicate currently returns a bare 500.
 */
export default function CataloguePage() {
  return (
    <Screen
      section="Catalogue"
      title="Collections"
      subtitle="Manage seasonal collections"
      actions={<ActionButton label="New collection" />}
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
  )
}
