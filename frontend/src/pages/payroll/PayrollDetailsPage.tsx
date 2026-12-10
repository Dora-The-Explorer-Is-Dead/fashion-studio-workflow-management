import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { formatDate, formatMoney } from "@/lib/format"
import { payrolls } from "@/services/mock/payroll"

/*
 * Wireframe 39 — payroll details. Route: /payroll/:payrollId
 *
 * BACKEND: NO ENDPOINT YET.
 *   Load:    GET /api/payroll/:id -> Payroll
 *   Approve: procedure sp_update_payroll_status(payroll_id, new_status, notes)
 *            Statuses: draft -> approved -> paid, or cancelled.
 *            "paid" requires paidAt (the procedure sets it).
 *   Amounts can only change while the record is draft; payroll records can
 *   never be deleted (cancel instead).
 */
export default function PayrollDetailsPage() {
  const payroll = payrolls[0]

  return (
    <Screen
      section="Payroll"
      title="Payroll details"
      subtitle={`${payroll.employeeName} · ${formatDate(payroll.periodStart, { withYear: false })} – ${formatDate(payroll.periodEnd)}`}
      actions={<ActionButton label="Approve payroll" to="/payroll" demoSave />}
    >
      <StatCards
        items={[
          { label: "Regular wages", value: formatMoney(payroll.regularWages) },
          { label: "Overtime earnings", value: formatMoney(payroll.overtimeEarnings) },
          { label: "Piece earnings", value: formatMoney(payroll.pieceEarnings) },
          { label: "Deductions", value: formatMoney(payroll.deductions) },
          { label: "Net payable", value: formatMoney(payroll.netPayable) },
        ]}
      />
    </Screen>
  )
}
