import { useParams } from "react-router-dom"

import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { RuleNote } from "@/components/shared/RuleNote"
import { Screen } from "@/components/shared/Screen"
import { SIZING_TYPE_LABELS, toOptions } from "@/lib/enums"
import { formatDate } from "@/lib/format"
import { articles } from "@/services/mock/catalogue"
import { sizes } from "@/services/mock/sizeCharts"
import { measurements, wearers } from "@/services/mock/wearers"

/*
 * Wireframe 4 — add dress, step 2 of 3. Route: /orders/:orderId/dresses/new
 *
 * BACKEND, two calls per dress, in this order:
 *
 * 1. dressesApi.create(input)  ->  POST /api/dresses
 *    Body (DressInput):
 *      orderId          number   from the URL (useParams), NOT from the form
 *      wearerId         number   required
 *      dressName        string   1-150 chars
 *      sizingType       "custom" | "standard"
 *      sizeChartSizeId  number   REQUIRED when standard; must be null/absent when custom
 *      articleId        number | null   optional
 *      measurementId    number | null   optional link to the wearer's body measurement
 *      agreedPrice      number   >= 0
 *      requiredDate     "YYYY-MM-DD" | null
 *      designNotes      string | null
 *    Selects return strings: convert ids with Number(), and send "" as null.
 *
 * 2. dressesApi.addGarmentMeasurement(dress.dressId, input)  ->  POST /api/dresses/:id/measurements
 *    Body: { measurements: { chest: 36, ... }, sizeLabel?, sourceChartName?, notes? }
 *    At least one measurement. Only ONE per dress (dress_id is the primary key).
 *
 * WHY STEP 2 MATTERS: the database refuses to confirm an order unless EVERY
 * non-cancelled dress has a garment measurement. The original wireframe had
 * no garment measurement fields, so an order built through this screen could
 * never be confirmed. For standard sizing, prefill these from the chosen
 * size's chart values (sizeChartsApi.get(id).sizes[n].measurements) and send
 * sizeLabel + sourceChartName with them.
 *
 * Option sources once live: wearersApi.list(), articlesApi.list({ active: "true" }),
 * sizeChartsApi.get(chartId).sizes, wearersApi.measurements(wearerId).
 */
export default function AddDressPage() {
  const { orderId = "2" } = useParams()

  return (
    <Screen
      section="Orders"
      title="Add dress"
      subtitle="Step 2 of 3 · Garment and sizing"
      actions={
        <>
          <ActionButton label="Save and add another" to={`/orders/${orderId}/dresses/new`} variant="outline" demoSave />
          <ActionButton label="Continue to review" to={`/orders/${orderId}/review`} demoSave />
        </>
      }
    >
      <FormCard
        title="Dress"
        fields={[
          { label: "Dress name", name: "dressName", value: "Formal embroidered dress", required: true, maxLength: 150 },
          {
            label: "Wearer",
            name: "wearerId",
            type: "select",
            required: true,
            options: wearers.map((wearer) => ({ value: String(wearer.wearerId), label: wearer.fullName })),
          },
          {
            label: "Article (optional)",
            name: "articleId",
            type: "select",
            options: [
              { value: "", label: "Bespoke (no article)" },
              ...articles.map((article) => ({ value: String(article.articleId), label: `${article.articleName} · ${article.sku}` })),
            ],
          },
          { label: "Sizing type", name: "sizingType", type: "select", value: "custom", options: toOptions(SIZING_TYPE_LABELS) },
          {
            label: "Standard size",
            name: "sizeChartSizeId",
            type: "select",
            hint: "Required for standard sizing. Leave empty for custom.",
            options: [
              { value: "", label: "None (custom sizing)" },
              ...sizes.map((size) => ({ value: String(size.sizeChartSizeId), label: size.sizeLabel })),
            ],
          },
          {
            label: "Body measurement record",
            name: "measurementId",
            type: "select",
            hint: "Optional. The wearer's measurement this dress is based on.",
            options: [
              { value: "", label: "None" },
              ...measurements.map((record) => ({ value: String(record.measurementId), label: formatDate(record.measurementDate) })),
            ],
          },
          { label: "Agreed price (Rs.)", name: "agreedPrice", type: "number", value: "60000", required: true, min: 0, step: 0.01 },
          { label: "Required date", name: "requiredDate", type: "date", value: "2026-12-25" },
          { label: "Design notes", name: "designNotes", type: "textarea" },
        ]}
      />

      {/* Sent separately to POST /dresses/:id/measurements after the dress is created. */}
      <FormCard
        title="Garment measurements"
        fields={[
          { label: "Chest", name: "chest", type: "number", value: "36", min: 0.01, max: 9999.99, step: 0.01 },
          { label: "Waist", name: "waist", type: "number", value: "30", min: 0.01, max: 9999.99, step: 0.01 },
          { label: "Hip", name: "hip", type: "number", value: "38", min: 0.01, max: 9999.99, step: 0.01 },
          { label: "Shoulder", name: "shoulder", type: "number", value: "14", min: 0.01, max: 9999.99, step: 0.01 },
          { label: "Sleeve length", name: "sleeveLength", type: "number", value: "22", min: 0.01, max: 9999.99, step: 0.01 },
          { label: "Shirt length", name: "shirtLength", type: "number", value: "48", min: 0.01, max: 9999.99, step: 0.01 },
          { label: "Notes", name: "notes", type: "textarea" },
        ]}
      />
      <RuleNote text="Every dress needs garment measurements before the order can be confirmed. They cannot be changed after confirmation." />
    </Screen>
  )
}
