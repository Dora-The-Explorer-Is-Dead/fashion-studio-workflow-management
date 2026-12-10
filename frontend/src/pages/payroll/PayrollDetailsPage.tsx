import { CommandButton } from "@/components/shared/ActionButton"
import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { DetailList } from "@/components/shared/DetailList"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { COMPENSATION_TYPE_LABELS, PAYROLL_STATUS_LABELS } from "@/lib/enums"
import { formatDate, formatDateTime, formatMoney } from "@/lib/format"
import { payrollApi } from "@/services/resources"

/*
 * Wireframe 39 — payroll details. Route: /payroll/:payrollId
 * sp_update_payroll_status: draft, approved, paid; or cancelled with a reason.
 */
export default function PayrollDetailsPage() {
  const payrollId = useRouteId("payrollId")!
  const action = useAction()
  const page = useLoad(["payroll", payrollId], () => payrollApi.get(payrollId))

  return (
    <QueryView query={page}>
      {(payroll) => (
        <Screen
          section="Payroll"
          title="Payroll details"
          subtitle={`${payroll.employeeName} · ${formatDate(payroll.periodStart, { withYear: false })} – ${formatDate(payroll.periodEnd)} · ${PAYROLL_STATUS_LABELS[payroll.payrollStatus]}`}
          actions={
            ["draft", "approved"].includes(payroll.payrollStatus) && (
              <>
                <ConfirmButton
                  label="Cancel payroll"
                  title="Cancel this payroll record?"
                  description="It stays in the history, and the week can be generated again."
                  reason="Reason for cancelling"
                  disabled={action.busy}
                  onConfirm={(reason) => action.run(() => payrollApi.setStatus(payrollId, "cancelled", reason))}
                />
                <CommandButton
                  disabled={action.busy}
                  onClick={() =>
                    action.run(() => payrollApi.setStatus(payrollId, payroll.payrollStatus === "draft" ? "approved" : "paid"))
                  }
                >
                  {payroll.payrollStatus === "draft" ? "Approve payroll" : "Mark as paid"}
                </CommandButton>
              </>
            )
          }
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
          <DetailList
            items={[
              { label: "Job title", value: payroll.jobTitle },
              { label: "Pay type", value: COMPENSATION_TYPE_LABELS[payroll.compensationType] },
              { label: "Paid at", value: formatDateTime(payroll.paidAt) },
              { label: "Notes", value: payroll.notes ?? "—" },
            ]}
          />
        </Screen>
      )}
    </QueryView>
  )
}
