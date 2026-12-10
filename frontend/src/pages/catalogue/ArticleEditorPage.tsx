import { useSearchParams } from "react-router-dom"

import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { ACTIVE_OPTIONS } from "@/lib/enums"
import { articlesApi, collectionsApi, sizeChartsApi } from "@/services/resources"

/* Wireframe 16 — /catalogue/articles/new and /catalogue/articles/:articleId */
export default function ArticleEditorPage() {
  const articleId = useRouteId("articleId")
  const [params] = useSearchParams()
  const action = useAction()
  const page = useLoad(["articles", articleId, "edit"], async () => {
    const [article, collections, charts] = await Promise.all([
      articleId ? articlesApi.get(articleId) : null,
      collectionsApi.list(),
      sizeChartsApi.list(),
    ])
    return { article, collections, charts }
  })

  return (
    <QueryView query={page}>
      {({ article, collections, charts }) => (
        <FormScreen
          section="Catalogue"
          title={article ? "Edit article" : "New article"}
          subtitle={article ? `${article.sku} · ${article.collectionName}` : "Add an article to a collection"}
          actions={
            article && (
              <ConfirmButton
                label="Delete"
                title={`Delete ${article.articleName}?`}
                description="Articles already used by a dress cannot be deleted. Make them inactive instead."
                disabled={action.busy}
                onConfirm={() =>
                  action.run(() => articlesApi.remove(article.articleId), {
                    success: "Article deleted",
                    to: `/catalogue/collections/${article.collectionId}`,
                  })
                }
              />
            )
          }
          submitLabel="Save article"
          success="Article saved"
          onSubmit={async (values) => {
            const input = {
              collectionId: Number(values.required("collectionId")),
              sizeChartId: Number(values.required("sizeChartId")),
              articleName: values.required("articleName"),
              sku: values.required("sku"),
              basePrice: values.number("basePrice"),
              description: values.text("description"),
              isActive: values.required("isActive") === "true",
            }
            await (articleId ? articlesApi.update(articleId, input) : articlesApi.create(input))
            return `/catalogue/collections/${input.collectionId}`
          }}
        >
          <FormCard
            fields={[
              { label: "Article name", name: "articleName", value: article?.articleName, required: true, maxLength: 150 },
              { label: "SKU", name: "sku", value: article?.sku, required: true, maxLength: 50, hint: "Must be unique" },
              {
                label: "Collection",
                name: "collectionId",
                type: "select",
                required: true,
                value: String(article?.collectionId ?? params.get("collectionId") ?? ""),
                options: [
                  { value: "", label: "Choose a collection" },
                  ...collections.map((item) => ({ value: String(item.collectionId), label: item.collectionName })),
                ],
              },
              {
                label: "Size chart",
                name: "sizeChartId",
                type: "select",
                required: true,
                value: article ? String(article.sizeChartId) : undefined,
                options: charts
                  .filter((chart) => chart.isActive || chart.sizeChartId === article?.sizeChartId)
                  .map((chart) => ({ value: String(chart.sizeChartId), label: chart.chartName })),
              },
              { label: "Base price (Rs.)", name: "basePrice", type: "number", value: String(article?.basePrice ?? ""), min: 0, step: 0.01 },
              { label: "Status", name: "isActive", type: "select", value: String(article?.isActive ?? true), options: ACTIVE_OPTIONS },
              { label: "Description", name: "description", type: "textarea", value: article?.description ?? "" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
