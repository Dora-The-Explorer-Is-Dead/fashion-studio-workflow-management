import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { formatAmount, formatDate, formatMoney } from "@/lib/format"
import { payrollApi } from "@/services/resources"

/* Wireframe 37 — payroll register: view v_payroll_summary. Net pay is a generated column. */
export default function PayrollPage() {
  const page = useLoad(["payroll"], async () => {
    const [payrolls, summary] = await Promise.all([payrollApi.list(), payrollApi.summary()])
    return { payrolls, summary }
  })

  return (
    <QueryView query={page}>
      {({ payrolls, summary }) => (
        <Screen
          section="Payroll"
          title="Weekly payroll"
          subtitle="Newest week first"
          actions={<ActionButton label="Generate payroll" to="/payroll/generate" />}
        >
          <StatCards
            items={[
              { label: `Awaiting approval (${summary.draftCount})`, value: formatMoney(summary.pendingApprovalTotal) },
              { label: `Approved, unpaid (${summary.approvedCount})`, value: formatMoney(summary.outstandingTotal) },
              { label: `Paid (${summary.paidCount})`, value: formatMoney(summary.paidTotal) },
            ]}
          />
          <TableCard
            title="Payroll register"
            rows={payrolls}
            columns={[
              { key: "employeeName", header: "Employee" },
              {
                key: "periodStart",
                header: "Week",
                format: (value, row) => `${formatDate(value, { withYear: false })} – ${formatDate(row.periodEnd)}`,
              },
              { key: "regularWages", header: "Wages", format: formatAmount },
              { key: "overtimeEarnings", header: "Overtime", format: formatAmount },
              { key: "pieceEarnings", header: "Piece", format: formatAmount },
              { key: "deductions", header: "Deductions", format: formatAmount },
              { key: "netPayable", header: "Net", format: formatAmount },
              { key: "payrollStatus", header: "Status", as: "status" },
            ]}
            rowLink={(row) => `/payroll/${row.payrollId}`}
            filters={["periodStart", "payrollStatus"]}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
