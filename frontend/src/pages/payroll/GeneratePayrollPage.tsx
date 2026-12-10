import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { employees } from "@/services/mock/employees"

/*
 * Wireframe 38 — generate payroll.
 *
 * BACKEND: NO ENDPOINT YET. Two procedures:
 *   One employee:  sp_generate_weekly_payroll(employee_id, period_start, period_end, deductions, notes)
 *   Everyone:      sp_generate_all_weekly_payroll(period_start, period_end)
 *                  — takes NO deductions, which is why that field says "(individual)".
 * Database rules, worth checking in the form first:
 *   - the period must cover EXACTLY 7 days (periodEnd = periodStart + 6)
 *   - the period must have ENDED (periodEnd before today, Asia/Karachi)
 *   - one non-cancelled payroll per employee per period
 * Dates are sent as "YYYY-MM-DD".
 */
export default function GeneratePayrollPage() {
  return (
    <Screen
      section="Payroll"
      title="Generate payroll"
      subtitle="Select completed weekly period"
      actions={<ActionButton label="Generate" to="/payroll" demoSave />}
    >
      <FormCard
        fields={[
          {
            label: "Employee",
            name: "employeeId",
            type: "select",
            options: [
              { value: "", label: "All active employees" },
              ...employees.map((employee) => ({ value: String(employee.employeeId), label: employee.fullName })),
            ],
          },
          { label: "Period start", name: "periodStart", type: "date", value: "2026-11-23", required: true },
          { label: "Period end", name: "periodEnd", type: "date", value: "2026-11-29", required: true, hint: "Exactly 6 days after the start, and already past" },
          { label: "Deductions (individual)", name: "deductions", type: "number", value: "500", min: 0, step: 0.01, hint: "Ignored when generating for everyone" },
          { label: "Notes", name: "notes", value: "Weekly payroll" },
        ]}
      />
    </Screen>
  )
}
