import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { COMPENSATION_TYPE_LABELS, activeStatus } from "@/lib/enums"
import { useCan } from "@/lib/session"
import { employeesApi } from "@/services/resources"

/* Wireframe 25 — staff directory. */
export default function EmployeesPage() {
  const can = useCan()
  const page = useLoad(["employees"], employeesApi.list)

  return (
    <QueryView query={page}>
      {(employees) => (
        <Screen
          section="Employees"
          title="Employees"
          subtitle="Staff directory"
          actions={can("staff") && <ActionButton label="Add employee" to="/employees/new" />}
        >
          <TableCard
            title="Employees"
            rows={employees.map((employee) => ({ ...employee, status: activeStatus(employee.isActive) }))}
            columns={[
              { key: "fullName", header: "Name" },
              { key: "jobTitle", header: "Job title" },
              { key: "compensationType", header: "Pay type", format: (value) => COMPENSATION_TYPE_LABELS[value] },
              { key: "status", header: "Status", as: "status" },
            ]}
            rowLink={(row) => `/employees/${row.employeeId}`}
            filters={["jobTitle", "compensationType", "status"]}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
