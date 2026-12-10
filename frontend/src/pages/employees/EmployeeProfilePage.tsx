import { ActionButton } from "@/components/shared/ActionButton"
import { DetailList } from "@/components/shared/DetailList"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useLoad, useRouteId } from "@/lib/data"
import { COMPENSATION_TYPE_LABELS, activeStatus, statusLabel } from "@/lib/enums"
import { formatAmount, formatDate, formatTime } from "@/lib/format"
import { useCan } from "@/lib/session"
import { attendanceApi, employeesApi, payrollApi, productionApi } from "@/services/resources"

/* Wireframe 26 — employee profile. Route: /employees/:employeeId */
export default function EmployeeProfilePage() {
  const employeeId = useRouteId("employeeId")!
  const can = useCan()
  const page = useLoad(["employees", employeeId], async () => {
    const [employee, assignments, attendance, compensation, payroll] = await Promise.all([
      employeesApi.get(employeeId),
      productionApi.assignments(employeeId),
      attendanceApi.list({ employeeId }),
      employeesApi.compensation(employeeId),
      payrollApi.list({ employeeId }),
    ])
    return { employee, assignments, attendance, compensation, payroll }
  })

  return (
    <QueryView query={page}>
      {({ employee, assignments, attendance, compensation, payroll }) => (
        <Screen
          section="Employees"
          title="Employee profile"
          subtitle={`${employee.fullName} · ${employee.jobTitle}`}
          actions={can("staff") && <ActionButton label="Edit employee" to={`/employees/${employeeId}/edit`} />}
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
                  { label: "Address", value: employee.address ?? "—" },
                  { label: "Compensation", value: COMPENSATION_TYPE_LABELS[employee.compensationType] },
                  { label: "Hire date", value: formatDate(employee.hireDate) },
                  { label: "Status", value: statusLabel(activeStatus(employee.isActive)) },
                  { label: "Notes", value: employee.notes ?? "—" },
                ]}
              />
            </TabsContent>
            <TabsContent value="Assignments">
              <TableCard
                title="Assignments"
                rows={assignments}
                columns={[
                  { key: "stageName", header: "Stage" },
                  { key: "dressName", header: "Dress" },
                  { key: "assignedAt", header: "Assigned", format: (value) => formatDate(value) },
                  { key: "agreedPiecePayment", header: "Piece fee", format: (value) => (value === null ? "—" : formatAmount(value)) },
                  { key: "assignmentStatus", header: "Status", as: "status" },
                ]}
                rowLink={(row) => `/production/assignments/${row.assignmentId}`}
              />
            </TabsContent>
            <TabsContent value="Attendance">
              <TableCard
                title="Attendance"
                rows={attendance}
                columns={[
                  { key: "attendanceDate", header: "Date", format: (value) => formatDate(value) },
                  { key: "attendanceStatus", header: "Status", as: "status" },
                  { key: "checkIn", header: "In", format: formatTime },
                  { key: "checkOut", header: "Out", format: formatTime },
                  { key: "regularHours", header: "Regular hours" },
                  { key: "overtimeHours", header: "Overtime hours" },
                ]}
              />
            </TabsContent>
            <TabsContent value="Compensation" className="space-y-3">
              {employee.compensationType === "wage" ? (
                <>
                  <TableCard
                    title="Compensation history"
                    rows={compensation}
                    columns={[
                      { key: "effectiveFrom", header: "Effective from", format: (value) => formatDate(value) },
                      { key: "effectiveTo", header: "Effective to", format: (value) => (value ? formatDate(value) : "Current") },
                      { key: "weeklyWage", header: "Weekly wage", format: formatAmount },
                      { key: "overtimeHourlyRate", header: "Overtime rate", format: formatAmount },
                      { key: "notes", header: "Notes" },
                    ]}
                  />
                  <ActionButton label="New agreement" to={`/employees/${employeeId}/compensation`} variant="outline" />
                </>
              ) : (
                <RuleNote label="Piece rate" text="Paid per completed assignment. The amount is agreed on each assignment." />
              )}
            </TabsContent>
            <TabsContent value="Payroll">
              <TableCard
                title="Payroll"
                rows={payroll}
                columns={[
                  {
                    key: "periodStart",
                    header: "Week",
                    format: (value, row) => `${formatDate(value, { withYear: false })} – ${formatDate(row.periodEnd)}`,
                  },
                  { key: "grossEarnings", header: "Gross", format: formatAmount },
                  { key: "deductions", header: "Deductions", format: formatAmount },
                  { key: "netPayable", header: "Net", format: formatAmount },
                  { key: "payrollStatus", header: "Status", as: "status" },
                ]}
                rowLink={(row) => `/payroll/${row.payrollId}`}
              />
            </TabsContent>
          </Tabs>
        </Screen>
      )}
    </QueryView>
  )
}
