import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { sizeChartsApi } from "@/services/resources"

/* New size chart: name it here, then add sizes in the chart editor. */
export default function NewChartPage() {
  return (
    <FormScreen
      section="Size charts"
      title="New chart"
      subtitle="Sizes are added in the next step"
      submitLabel="Create chart"
      success="Chart created"
      onSubmit={async (values) => {
        const chart = await sizeChartsApi.create({ chartName: values.required("chartName") })
        return `/size-charts/${chart.sizeChartId}`
      }}
    >
      <FormCard fields={[{ label: "Chart name", name: "chartName", required: true, maxLength: 150, hint: "Must be unique" }]} />
    </FormScreen>
  )
}
