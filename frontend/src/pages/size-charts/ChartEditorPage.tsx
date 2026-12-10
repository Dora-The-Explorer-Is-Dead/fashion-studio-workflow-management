import { useState } from "react"

import { CommandButton } from "@/components/shared/ActionButton"
import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { Button } from "@/components/ui/button"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { GARMENT_FIELDS, GARMENT_FIELD_NAMES } from "@/lib/form"
import { useCan } from "@/lib/session"
import { sizeChartsApi } from "@/services/resources"
import type { SizeChartSize } from "@/services/types"

/*
 * Wireframe 18 — chart editor. Route: /size-charts/:chartId
 * Deleting a size in use is refused by its foreign key.
 */
export default function ChartEditorPage() {
  const chartId = useRouteId("chartId")!
  const can = useCan()
  const action = useAction()
  const [editing, setEditing] = useState<SizeChartSize | null>(null)
  const [formVersion, setFormVersion] = useState(0)
  const page = useLoad(["size-charts", chartId], () => sizeChartsApi.get(chartId))

  /** Show the form for one size, or a blank one. */
  const openForm = (size: SizeChartSize | null) => {
    setEditing(size)
    setFormVersion((version) => version + 1)
  }

  return (
    <QueryView query={page}>
      {(chart) => (
        <div className="space-y-6">
          <Screen
            section="Size charts"
            title="Chart editor"
            subtitle={`${chart.chartName} · ${chart.sizes.length} sizes`}
            actions={
              can("staff") && (
                <CommandButton
                  variant="outline"
                  disabled={action.busy}
                  onClick={() =>
                    action.run(() => sizeChartsApi.setActive(chartId, !chart.isActive), {
                      success: chart.isActive ? "Chart deactivated" : "Chart activated",
                    })
                  }
                >
                  {chart.isActive ? "Deactivate" : "Activate"}
                </CommandButton>
              )
            }
          >
            <TableCard
              title="Measurements matrix"
              // Measurements are JSONB: spread them into one column each.
              rows={chart.sizes.map((size) => ({
                size,
                sizeLabel: size.sizeLabel,
                chest: size.measurements.chest,
                waist: size.measurements.waist,
                hip: size.measurements.hip,
                shoulder: size.measurements.shoulder,
                sleeveLength: size.measurements.sleeveLength,
                shirtLength: size.measurements.shirtLength,
              }))}
              emptyMessage="No sizes yet. Add the first one below."
              columns={[
                { key: "sizeLabel", header: "Size" },
                { key: "chest", header: "Chest" },
                { key: "waist", header: "Waist" },
                { key: "hip", header: "Hip" },
                { key: "shoulder", header: "Shoulder" },
                { key: "sleeveLength", header: "Sleeve" },
                { key: "shirtLength", header: "Length" },
              ]}
              rowActions={({ size }) => (
                <>
                  <Button variant="ghost" size="sm" disabled={!chart.isActive} onClick={() => openForm(size)}>
                    Edit
                  </Button>
                  <ConfirmButton
                    size="row"
                    label="Delete"
                    title={`Delete size ${size.sizeLabel}?`}
                    description="Sizes already used by a dress cannot be deleted."
                    onConfirm={() =>
                      action.run(() => sizeChartsApi.removeSize(chartId, size.sizeChartSizeId), { success: "Size deleted" })
                    }
                  />
                </>
              )}
            />
            <RuleNote text="Changes apply to every article using this chart. Confirmed orders keep the measurements they were confirmed with." />
          </Screen>

          {chart.isActive && (
            <FormScreen
              key={formVersion}
              section="Size charts"
              title={editing ? `Edit size ${editing.sizeLabel}` : "Add size"}
              submitLabel={editing ? "Save size" : "Add size"}
              actions={
                editing && (
                  <CommandButton variant="outline" onClick={() => openForm(null)}>
                    Stop editing
                  </CommandButton>
                )
              }
              success="Size saved"
              onSubmit={async (values) => {
                const input = {
                  sizeLabel: values.required("sizeLabel"),
                  measurements: values.numbers(GARMENT_FIELD_NAMES),
                }
                await (editing
                  ? sizeChartsApi.updateSize(chartId, editing.sizeChartSizeId, input)
                  : sizeChartsApi.addSize(chartId, input))
                openForm(null)
                return `/size-charts/${chartId}`
              }}
            >
              <FormCard
                fields={[
                  { label: "Size", name: "sizeLabel", value: editing?.sizeLabel, required: true, maxLength: 50 },
                  ...GARMENT_FIELDS.map((field) => ({
                    ...field,
                    type: "number" as const,
                    value: String(editing?.measurements[field.name] ?? ""),
                    min: 0.01,
                    step: 0.01,
                  })),
                ]}
              />
            </FormScreen>
          )}
        </div>
      )}
    </QueryView>
  )
}
