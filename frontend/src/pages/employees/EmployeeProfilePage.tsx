import { ActionButton } from "@/components/shared/ActionButton"
import { DetailList } from "@/components/shared/DetailList"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { COMPENSATION_TYPE_LABELS } from "@/lib/enums"
import { formatAmount, formatDate } from "@/lib/format"
import { compensationHistory, employees } from "@/services/mock/employees"

const emptyTabs = ["Assignments", "Attendance", "Payroll"]

/*
 * Wireframe 26 — employee profile. Route: /employees/:employeeId
 *
 * BACKEND: NO ENDPOINT YET. Expected:
 *   GET /api/employees/:id                 -> Employee
 *   GET /api/employees/:id/compensation    -> EmployeeCompensation[]
 * The empty tabs map to production_assignment, employee_attendance and
 * employee_payroll filtered by employee_id.
 */
export default function EmployeeProfilePage() {
  const employee = employees[0]

  return (
    <Screen
      section="Employees"
      title="Employee profile"
      subtitle={`${employee.fullName} · ${employee.jobTitle}`}
      actions={<ActionButton label="Edit employee" to={`/employees/${employee.employeeId}/edit`} />}
    >
      <Tabs defaultValue="Profile">
        <div className="overflow-x-auto">
          <TabsList>
            {["Profile", "Assignments", "Attendance", "Compensation", "Payroll"].map((tab) => (
              <TabsTrigger key={tab} value={tab}>
                {tab}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="Profile">
          <DetailList
            items={[
              { label: "Name", value: employee.fullName },
              { label: "Job title", value: employee.jobTitle },
              { label: "Phone", value: employee.phone ?? "—" },
              { label: "Compensation", value: COMPENSATION_TYPE_LABELS[employee.compensationType] },
              { label: "Hire date", value: formatDate(employee.hireDate) },
            ]}
          />
        </TabsContent>
        <TabsContent value="Compensation" className="space-y-3">
          <TableCard
            title="Compensation history"
            rows={compensationHistory}
            columns={[
              { key: "effectiveFrom", header: "Effective from", format: (value) => formatDate(value) },
              { key: "effectiveTo", header: "Effective to", format: (value) => (value ? formatDate(value) : "Current") },
              { key: "weeklyWage", header: "Weekly wage", format: formatAmount },
              { key: "overtimeHourlyRate", header: "Overtime rate", format: formatAmount },
            ]}
          />
          <ActionButton label="New agreement" to={`/employees/${employee.employeeId}/compensation`} variant="outline" />
        </TabsContent>
        {emptyTabs.map((tab) => (
          <TabsContent key={tab} value={tab}>
            <p className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
              {tab} is not in the wireframes yet.
            </p>
          </TabsContent>
        ))}
      </Tabs>
    </Screen>
  )
}
