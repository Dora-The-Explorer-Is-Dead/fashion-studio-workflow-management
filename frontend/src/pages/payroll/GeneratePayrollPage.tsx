import { useState } from "react"

import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { useLoad } from "@/lib/data"
import { addDays, todayApiDate } from "@/lib/format"
import { employeesApi, payrollApi } from "@/services/resources"

/** Monday of last week, in studio time. */
function lastMonday() {
  const today = todayApiDate()
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7
  return addDays(today, -weekday - 7)
}

/*
 * Wireframe 38 — generate payroll.
 * One employee: sp_generate_weekly_payroll. Everyone: sp_generate_all_weekly_payroll,
 * which uses a cursor and reports how many it generated, skipped and failed.
 */
export default function GeneratePayrollPage() {
  const [employeeId, setEmployeeId] = useState("")
  const page = useLoad(["employees"], employeesApi.list)

  return (
    <QueryView query={page}>
      {(employees) => (
        <FormScreen
          section="Payroll"
          title="Generate payroll"
          subtitle="Select a completed weekly period"
          submitLabel="Generate"
          onSubmit={async (values) => {
            const period = { periodStart: values.required("periodStart"), periodEnd: values.required("periodEnd") }
            if (!employeeId) {
              await payrollApi.generateAll(period)
              return "/payroll"
            }
            const payroll = await payrollApi.generate({
              ...period,
              employeeId: Number(employeeId),
              deductions: values.number("deductions") ?? 0,
              notes: values.text("notes"),
            })
            return `/payroll/${payroll.payrollId}`
          }}
        >
          <FormCard
            fields={[
              {
                label: "Employee",
                name: "employeeId",
                type: "select",
                onChange: setEmployeeId,
                options: [
                  { value: "", label: "All active employees" },
                  ...employees.map((employee) => ({ value: String(employee.employeeId), label: employee.fullName })),
                ],
              },
              { label: "Period start", name: "periodStart", type: "date", value: lastMonday(), required: true },
              {
                label: "Period end",
                name: "periodEnd",
                type: "date",
                value: addDays(lastMonday(), 6),
                required: true,
                hint: "Seven days in total, already finished",
              },
              ...(employeeId
                ? [
                    { label: "Deductions (Rs.)", name: "deductions", type: "number" as const, value: "0", min: 0, step: 0.01 },
                    { label: "Notes", name: "notes", type: "textarea" as const },
                  ]
                : []),
            ]}
          />
          <RuleNote text="Wages come from the agreement covering the week, overtime from attendance after 20:00, and piece earnings from assignments completed that week. Incomplete attendance blocks the calculation." />
        </FormScreen>
      )}
    </QueryView>
  )
}
