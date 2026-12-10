import { ActionButton } from "@/components/shared/ActionButton"
import { DetailList } from "@/components/shared/DetailList"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatAmount, formatDate } from "@/lib/format"
import { articles, collections } from "@/services/mock/catalogue"

/*
 * Wireframe 15 — collection details. Route: /catalogue/collections/:collectionId
 *
 * BACKEND:
 *   collectionsApi.get(collectionId)       ->  GET /api/collections/:id
 *   articlesApi.list({ collectionId })     ->  GET /api/articles?collectionId=:id
 *
 * Articles link by integer articleId: the API has no lookup by SKU.
 * basePrice is nullable (render "—").
 */
export default function CollectionDetailsPage() {
  const collection = collections[0]

  return (
    <Screen
      section="Catalogue"
      title="Collection details"
      subtitle={collection.collectionName}
      actions={<ActionButton label="Add article" to="/catalogue/articles/new" />}
    >
      <DetailList
        items={[
          { label: "Collection name", value: collection.collectionName },
          { label: "Launch date", value: formatDate(collection.launchDate) },
        ]}
      />
      <TableCard
        title="Articles"
        rows={articles}
        columns={[
          { key: "sku", header: "SKU" },
          { key: "articleName", header: "Article" },
          { key: "chartName", header: "Size chart" },
          { key: "basePrice", header: "Base price", format: (value) => (value === null ? "—" : formatAmount(value)) },
        ]}
        rowLink={(row) => `/catalogue/articles/${row.articleId}`}
      />
    </Screen>
  )
}
