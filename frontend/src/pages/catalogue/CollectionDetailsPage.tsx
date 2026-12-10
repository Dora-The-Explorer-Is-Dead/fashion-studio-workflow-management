import { ActionButton } from "@/components/shared/ActionButton"
import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { DetailList } from "@/components/shared/DetailList"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { TableCard } from "@/components/shared/TableCard"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { activeStatus } from "@/lib/enums"
import { formatAmount, formatDate } from "@/lib/format"
import { articlesApi, collectionsApi } from "@/services/resources"

/* Wireframe 15 — collection details. Route: /catalogue/collections/:collectionId */
export default function CollectionDetailsPage() {
  const collectionId = useRouteId("collectionId")!
  const action = useAction()
  const page = useLoad(["collections", collectionId], async () => {
    const [collection, articles] = await Promise.all([
      collectionsApi.get(collectionId),
      articlesApi.list({ collectionId }),
    ])
    return { collection, articles }
  })

  return (
    <QueryView query={page}>
      {({ collection, articles }) => (
        <Screen
          section="Catalogue"
          title="Collection details"
          subtitle={collection.collectionName}
          actions={
            <>
              <ConfirmButton
                label="Delete"
                title={`Delete ${collection.collectionName}?`}
                description="Only collections without articles can be deleted."
                disabled={action.busy}
                onConfirm={() =>
                  action.run(() => collectionsApi.remove(collectionId), { success: "Collection deleted", to: "/catalogue" })
                }
              />
              <ActionButton label="Edit" to={`/catalogue/collections/${collectionId}/edit`} variant="outline" />
              <ActionButton label="Add article" to={`/catalogue/articles/new?collectionId=${collectionId}`} />
            </>
          }
        >
          <DetailList
            items={[
              { label: "Collection name", value: collection.collectionName },
              { label: "Launch date", value: formatDate(collection.launchDate) },
              { label: "Description", value: collection.description ?? "—" },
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
              { key: "isActive", header: "Status", format: (value) => <StatusBadge status={activeStatus(value)} /> },
            ]}
            rowLink={(row) => `/catalogue/articles/${row.articleId}`}
          />
        </Screen>
      )}
    </QueryView>
  )
}
