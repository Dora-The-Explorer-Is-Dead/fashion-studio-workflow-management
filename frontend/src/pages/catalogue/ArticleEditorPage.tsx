import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { charts } from "@/services/mock/sizeCharts"
import { collections } from "@/services/mock/catalogue"

/*
 * Wireframe 16 — article editor.
 * Routes: /catalogue/articles/new and /catalogue/articles/:articleId
 *
 * BACKEND:
 *   Create: articlesApi.create(input)              ->  POST  /api/articles
 *   Edit:   articlesApi.get(id), then update(id, changedFields)  ->  PATCH /api/articles/:id
 *   Body (ArticleInput):
 *     collectionId  number   required
 *     sizeChartId   number   required
 *     articleName   string   1-150 chars
 *     sku           string   1-50 chars, UNIQUE (duplicate -> bare 500 today)
 *     basePrice     number | null   >= 0
 *     description   string | null
 *     isActive      boolean  optional, defaults to true
 *   Roles: admin, manager or sales.
 *
 * Fixed here: the route used the SKU; it now uses articleId, and the selects
 * submit ids instead of names.
 */
export default function ArticleEditorPage() {
  return (
    <Screen
      section="Catalogue"
      title="Article editor"
      subtitle="Create or update an article"
      actions={<ActionButton label="Save article" to="/catalogue/collections/1" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Article name", name: "articleName", value: "Ivory Silk", required: true, maxLength: 150 },
          { label: "SKU", name: "sku", value: "WF-001", required: true, maxLength: 50, hint: "Must be unique" },
          {
            label: "Collection",
            name: "collectionId",
            type: "select",
            required: true,
            options: collections.map((collection) => ({ value: String(collection.collectionId), label: collection.collectionName })),
          },
          {
            label: "Size chart",
            name: "sizeChartId",
            type: "select",
            required: true,
            options: charts.map((chart) => ({ value: String(chart.sizeChartId), label: chart.chartName })),
          },
          { label: "Base price (Rs.)", name: "basePrice", type: "number", value: "60000", min: 0, step: 0.01 },
          { label: "Description", name: "description", type: "textarea", value: "Embroidered silk" },
        ]}
      />
    </Screen>
  )
}
