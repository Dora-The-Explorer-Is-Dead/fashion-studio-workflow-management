import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { formatAmount, formatMoney } from "@/lib/format"
import { reportsApi } from "@/services/resources"
import { REPORTS } from "@/pages/reports/reports"

/* Wireframe 44 — reports. Each one is a database view. */
export default function ReportsPage() {
  const page = useLoad(["reports"], reportsApi.financialOverview)

  return (
    <QueryView query={page}>
      {(overview) => (
        <Screen section="Reports" title="Reports" subtitle="Operational and financial reporting">
          <StatCards
            items={[
              { label: "Received from customers", value: formatMoney(overview.customerPaymentsReceived) },
              { label: "Customers owe", value: formatMoney(overview.customerOutstanding) },
              { label: "Material cost", value: formatMoney(overview.recordedMaterialCost) },
              { label: "Labour recorded", value: `${formatAmount(overview.recordedLabourHours)} h` },
              { label: "Payroll paid", value: formatMoney(overview.payrollPaid) },
              { label: "Payroll owed", value: formatMoney(overview.payrollOutstanding) },
            ]}
          />
          <TableCard
            title="Available reports"
            rows={REPORTS}
            columns={[
              { key: "name", header: "Report" },
              { key: "view", header: "Database view" },
            ]}
            rowLink={(row) => `/reports/${row.path}`}
          />
        </Screen>
      )}
    </QueryView>
  )
}
