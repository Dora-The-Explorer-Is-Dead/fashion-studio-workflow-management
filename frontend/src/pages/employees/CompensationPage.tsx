import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"

/*
 * Wireframe 28 — compensation agreement. Route: /employees/:employeeId/compensation
 *
 * BACKEND: NO ENDPOINT YET (table employee_compensation). Body:
 *   weeklyWage > 0, overtimeHourlyRate >= 0, effectiveFrom "YYYY-MM-DD",
 *   effectiveTo "YYYY-MM-DD" | null (>= effectiveFrom), notes.
 * Only ONE open agreement (effectiveTo null) per employee, and only one per
 * effectiveFrom date: close the current one before opening a new one.
 * Trigger fn_validate_employee_compensation adds further checks.
 */
export default function CompensationPage() {
  return (
    <Screen
      section="Employees"
      title="Compensation agreement"
      subtitle="Ahmed Khan · Wage employee"
      actions={<ActionButton label="Save agreement" to="/employees/1" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Weekly wage", name: "weeklyWage", type: "number", value: "12000", required: true, min: 0.01, step: 0.01 },
          { label: "Overtime hourly rate", name: "overtimeHourlyRate", type: "number", value: "300", min: 0, step: 0.01 },
          { label: "Effective from", name: "effectiveFrom", type: "date", value: "2026-12-05", required: true },
          { label: "Effective to", name: "effectiveTo", type: "date", hint: "Leave empty for an open agreement" },
        ]}
      />
    </Screen>
  )
}
