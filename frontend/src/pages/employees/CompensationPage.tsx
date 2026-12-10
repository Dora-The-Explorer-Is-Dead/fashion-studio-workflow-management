import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { useLoad, useRouteId } from "@/lib/data"
import { formatDate, formatMoney } from "@/lib/format"
import { employeesApi } from "@/services/resources"

/*
 * Wireframe 28 — compensation agreement. Route: /employees/:employeeId/compensation
 * The current agreement closes the day before this one starts. The trigger
 * refuses overlaps and changes to terms already used by approved payroll.
 */
export default function CompensationPage() {
  const employeeId = useRouteId("employeeId")!
  const page = useLoad(["employees", employeeId, "agreement"], async () => {
    const [employee, history] = await Promise.all([employeesApi.get(employeeId), employeesApi.compensation(employeeId)])
    return { employee, current: history.find((agreement) => agreement.effectiveTo === null) }
  })

  return (
    <QueryView query={page}>
      {({ employee, current }) => (
        <FormScreen
          section="Employees"
          title="Compensation agreement"
          subtitle={`${employee.fullName} · ${current ? `Current wage ${formatMoney(current.weeklyWage)} since ${formatDate(current.effectiveFrom)}` : "No current agreement"}`}
          submitLabel="Save agreement"
          success="Agreement saved"
          onSubmit={async (values) => {
            await employeesApi.addCompensation(employeeId, {
              weeklyWage: Number(values.required("weeklyWage")),
              overtimeHourlyRate: values.number("overtimeHourlyRate") ?? 0,
              effectiveFrom: values.required("effectiveFrom"),
              notes: values.text("notes"),
            })
            return `/employees/${employeeId}`
          }}
        >
          <FormCard
            fields={[
              { label: "Weekly wage (Rs.)", name: "weeklyWage", type: "number", value: String(current?.weeklyWage ?? ""), required: true, min: 0.01, step: 0.01 },
              { label: "Overtime hourly rate (Rs.)", name: "overtimeHourlyRate", type: "number", value: String(current?.overtimeHourlyRate ?? ""), min: 0, step: 0.01 },
              { label: "Effective from", name: "effectiveFrom", type: "date", required: true, hint: "Payroll needs one agreement for the whole week" },
              { label: "Notes", name: "notes", type: "textarea" },
            ]}
          />
          <RuleNote text="The current agreement ends the day before this one starts. Rates used by approved payroll are protected." />
        </FormScreen>
      )}
    </QueryView>
  )
}
