import { useState } from "react"
import { useLocation } from "react-router-dom"

import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { useLoad, useRouteId } from "@/lib/data"
import { SIZING_TYPE_LABELS, toOptions } from "@/lib/enums"
import { GARMENT_FIELDS, GARMENT_FIELD_NAMES } from "@/lib/form"
import { formatAmount, formatDate, formatOrderRef } from "@/lib/format"
import { articlesApi, dressesApi, ordersApi, sizeChartsApi, wearersApi } from "@/services/resources"
import type { SizingType } from "@/services/types"

/*
 * Wireframe 4 — step 2 of 3. Route: /orders/:orderId/dresses/new
 *
 * Custom sizing: garment measurements are typed here and saved with the dress.
 * Standard sizing: only the size is chosen. sp_confirm_order copies the chart's
 * measurements into the dress when the order is confirmed.
 */
export default function AddDressPage() {
  // "Save and add another" returns to this route: a new key gives a blank form.
  return <DressForm key={useLocation().key} />
}

function DressForm() {
  const orderId = useRouteId("orderId")!
  const [sizingType, setSizingType] = useState<SizingType>("custom")
  const [articleId, setArticleId] = useState("")
  const [wearerId, setWearerId] = useState("")

  const page = useLoad(["dress-form", orderId], async () => {
    const [order, wearers, articles, charts] = await Promise.all([
      ordersApi.get(orderId),
      wearersApi.list(),
      articlesApi.list({ active: "true" }),
      sizeChartsApi.list(),
    ])
    const active = charts.filter((chart) => chart.isActive)
    return {
      order,
      wearers,
      articles,
      charts: await Promise.all(active.map((chart) => sizeChartsApi.get(chart.sizeChartId))),
    }
  })
  const measurements = useLoad(["wearers", wearerId, "measurements"], async () =>
    wearerId ? wearersApi.measurements(Number(wearerId)) : [],
  )

  return (
    <QueryView query={page}>
      {({ order, wearers, articles, charts }) => {
        const article = articles.find((item) => String(item.articleId) === articleId)
        // An article can only use sizes from its own chart.
        const usableCharts = article ? charts.filter((chart) => chart.sizeChartId === article.sizeChartId) : charts

        return (
          <FormScreen
            section="Orders"
            title="Add dress"
            subtitle={`${formatOrderRef(orderId)} · ${order.customerName} · Step 2 of 3 · ${order.dresses.length} added so far`}
            actions={
              order.dresses.length > 0 && (
                <ActionButton label="Skip to review" to={`/orders/${orderId}/review`} variant="outline" />
              )
            }
            alternateLabel="Save and add another"
            submitLabel="Save and review"
            success="Dress added"
            onSubmit={async (values, button) => {
              const custom = sizingType === "custom"
              await dressesApi.create({
                orderId,
                wearerId: Number(values.required("wearerId")),
                articleId: values.number("articleId"),
                dressName: values.required("dressName"),
                sizingType,
                sizeChartSizeId: custom ? null : values.number("sizeChartSizeId"),
                measurementId: custom ? values.number("measurementId") : null,
                agreedPrice: Number(values.required("agreedPrice")),
                requiredDate: values.text("requiredDate"),
                designNotes: values.text("designNotes"),
                garmentMeasurements: custom ? values.numbers(GARMENT_FIELD_NAMES) : null,
                garmentNotes: custom ? values.text("garmentNotes") : null,
              })
              return button === "alternate" ? `/orders/${orderId}/dresses/new` : `/orders/${orderId}/review`
            }}
          >
            <FormCard
              title="Dress"
              fields={[
                {
                  label: "Article (optional)",
                  name: "articleId",
                  type: "select",
                  onChange: setArticleId,
                  options: [
                    { value: "", label: "Bespoke (no article)" },
                    ...articles.map((item) => ({
                      value: String(item.articleId),
                      label: `${item.articleName} · ${item.sku}`,
                    })),
                  ],
                },
                { label: "Dress name", name: "dressName", required: true, maxLength: 150 },
                {
                  label: "Wearer",
                  name: "wearerId",
                  type: "select",
                  required: true,
                  onChange: setWearerId,
                  options: [
                    { value: "", label: "Choose a wearer" },
                    ...wearers.map((wearer) => ({ value: String(wearer.wearerId), label: wearer.fullName })),
                  ],
                },
                {
                  label: "Agreed price (Rs.)",
                  name: "agreedPrice",
                  type: "number",
                  required: true,
                  min: 0,
                  step: 0.01,
                  hint: article?.basePrice ? `Base price ${formatAmount(article.basePrice)}` : undefined,
                },
                { label: "Required date", name: "requiredDate", type: "date", hint: "Leave empty to use the order's date" },
                {
                  label: "Sizing type",
                  name: "sizingType",
                  type: "select",
                  value: sizingType,
                  onChange: (value) => setSizingType(value as SizingType),
                  options: toOptions(SIZING_TYPE_LABELS),
                },
                { label: "Design notes", name: "designNotes", type: "textarea" },
              ]}
            />

            {sizingType === "standard" ? (
              <>
                <FormCard
                  key={articleId}
                  title="Standard size"
                  fields={[
                    {
                      label: "Size",
                      name: "sizeChartSizeId",
                      type: "select",
                      required: true,
                      options: [
                        { value: "", label: "Choose a size" },
                        ...usableCharts.flatMap((chart) =>
                          chart.sizes.map((size) => ({
                            value: String(size.sizeChartSizeId),
                            label: `${size.sizeLabel} · ${chart.chartName}`,
                          })),
                        ),
                      ],
                    },
                  ]}
                />
                <RuleNote text="The chart's measurements are copied into the dress when the order is confirmed, so later chart changes never affect it." />
              </>
            ) : (
              <>
                <FormCard
                  title="Garment measurements"
                  fields={[
                    {
                      label: "Based on body measurement",
                      name: "measurementId",
                      type: "select",
                      hint: wearerId ? "Optional" : "Choose a wearer first",
                      options: [
                        { value: "", label: "None" },
                        ...(measurements.data ?? []).map((record) => ({
                          value: String(record.measurementId),
                          label: `${formatDate(record.measurementDate)} · ${record.chest ?? "—"} / ${record.waist ?? "—"} / ${record.hip ?? "—"}`,
                        })),
                      ],
                    },
                    ...GARMENT_FIELDS.map((field) => ({ ...field, type: "number" as const, min: 0.01, step: 0.01 })),
                    { label: "Measurement notes", name: "garmentNotes", type: "textarea" },
                  ]}
                />
                <RuleNote text="A custom dress needs at least one garment measurement before its order can be confirmed. They cannot change after confirmation." />
              </>
            )}
          </FormScreen>
        )
      }}
    </QueryView>
  )
}
