import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { COMPENSATION_TYPE_LABELS, toOptions } from "@/lib/enums"
import { employees } from "@/services/mock/employees"

/*
 * Wireframe 22 — assign employee. Route: /production/stages/:dressStageId/assign
 *
 * BACKEND: NO ENDPOINT YET (table production_assignment). Body:
 *   dressStageId (from the URL), employeeId, compensationType, agreedPiecePayment, notes.
 * Rule (chk_assignment_compensation):
 *   piece_rate -> agreedPiecePayment REQUIRED and > 0
 *   wage       -> agreedPiecePayment must be NULL (clear the field, don't send 0)
 * Trigger fn_validate_production_assignment adds more checks (active employee,
 * stage not finished...).
 */
export default function AssignEmployeePage() {
  return (
    <Screen
      section="Production"
      title="Assign employee"
      subtitle="Stitching · Formal dress"
      actions={<ActionButton label="Assign" to="/production/stages/2" demoSave />}
    >
      <FormCard
        fields={[
          {
            label: "Employee",
            name: "employeeId",
            type: "select",
            required: true,
            options: employees.filter((employee) => employee.isActive).map((employee) => ({ value: String(employee.employeeId), label: employee.fullName })),
          },
          { label: "Compensation type", name: "compensationType", type: "select", value: "piece_rate", required: true, options: toOptions(COMPENSATION_TYPE_LABELS) },
          { label: "Agreed piece payment", name: "agreedPiecePayment", type: "number", value: "2500", min: 0.01, step: 0.01, hint: "Piece rate only; leave empty for wage" },
          { label: "Notes", name: "notes", value: "Stitching only" },
        ]}
      />
    </Screen>
  )
}
