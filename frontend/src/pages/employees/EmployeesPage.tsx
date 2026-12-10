import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { COMPENSATION_TYPE_LABELS } from "@/lib/enums"
import { employees } from "@/services/mock/employees"

/*
 * Wireframe 25 — staff directory.
 *
 * BACKEND: NO ENDPOINT YET (table employee). Expected: GET /api/employees
 * returning Employee[] (services/types.ts). compensationType is
 * "wage" | "piece_rate"; isActive is a boolean.
 */
export default function EmployeesPage() {
  return (
    <Screen
      section="Employees"
      title="Employees"
      subtitle="Staff directory"
      actions={<ActionButton label="Add employee" to="/employees/new" />}
    >
      <TableCard
        title="Employees"
        rows={employees}
        columns={[
          { key: "fullName", header: "Name" },
          { key: "jobTitle", header: "Job title" },
          { key: "compensationType", header: "Pay type", format: (value) => COMPENSATION_TYPE_LABELS[value] },
          { key: "isActive", header: "Status", format: (value) => (value ? "Active" : "Inactive") },
        ]}
        rowLink={(row) => `/employees/${row.employeeId}`}
        searchable
      />
    </Screen>
  )
}
