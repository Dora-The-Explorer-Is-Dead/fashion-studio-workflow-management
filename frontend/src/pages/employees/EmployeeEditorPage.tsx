import { useState } from "react"

import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { ACTIVE_OPTIONS, COMPENSATION_TYPE_LABELS, toOptions } from "@/lib/enums"
import { todayApiDate } from "@/lib/format"
import { employeesApi } from "@/services/resources"
import type { CompensationType } from "@/services/types"

const JOB_TITLES = ["Master Cutter", "Tailor", "Embroidery Artisan", "Pattern Maker", "Quality Controller", "Finishing Assistant"]

/*
 * Wireframe 27 — /employees/new and /employees/:employeeId/edit
 * A wage employee is created together with the first wage agreement. Pay type
 * and hire date are fixed afterwards, because payroll history depends on them.
 */
export default function EmployeeEditorPage() {
  const employeeId = useRouteId("employeeId")
  const [payType, setPayType] = useState<CompensationType>("wage")
  const page = useLoad(["employees", employeeId, "edit"], async () => (employeeId ? employeesApi.get(employeeId) : null))

  return (
    <QueryView query={page}>
      {(employee) => (
        <FormScreen
          section="Employees"
          title={employee ? "Edit employee" : "Add employee"}
          subtitle={employee?.fullName ?? "Create a staff record"}
          submitLabel="Save employee"
          success="Employee saved"
          onSubmit={async (values) => {
            const details = {
              fullName: values.required("fullName"),
              jobTitle: values.required("jobTitle"),
              phone: values.text("phone"),
              address: values.text("address"),
              notes: values.text("notes"),
            }
            const saved = employeeId
              ? await employeesApi.update(employeeId, { ...details, isActive: values.required("isActive") === "true" })
              : await employeesApi.create({
                  ...details,
                  compensationType: payType,
                  hireDate: values.required("hireDate"),
                  ...(payType === "wage" && {
                    weeklyWage: Number(values.required("weeklyWage")),
                    overtimeHourlyRate: values.number("overtimeHourlyRate") ?? 0,
                  }),
                })
            return `/employees/${saved.employeeId}`
          }}
        >
          <FormCard
            fields={[
              { label: "Full name", name: "fullName", value: employee?.fullName, required: true, minLength: 2, maxLength: 100 },
              { label: "Job title", name: "jobTitle", value: employee?.jobTitle, required: true, minLength: 2, maxLength: 100, suggestions: JOB_TITLES },
              { label: "Phone", name: "phone", type: "tel", value: employee?.phone ?? "", placeholder: "03XXXXXXXXX", maxLength: 20 },
              ...(employee
                ? [{ label: "Status", name: "isActive", type: "select" as const, value: String(employee.isActive), options: ACTIVE_OPTIONS }]
                : [
                    { label: "Hire date", name: "hireDate", type: "date" as const, value: todayApiDate(), required: true },
                    {
                      label: "Compensation type",
                      name: "compensationType",
                      type: "select" as const,
                      value: payType,
                      onChange: (value: string) => setPayType(value as CompensationType),
                      options: toOptions(COMPENSATION_TYPE_LABELS),
                    },
                  ]),
              ...(!employee && payType === "wage"
                ? [
                    { label: "Weekly wage (Rs.)", name: "weeklyWage", type: "number" as const, required: true, min: 0.01, step: 0.01 },
                    { label: "Overtime hourly rate (Rs.)", name: "overtimeHourlyRate", type: "number" as const, min: 0, step: 0.01 },
                  ]
                : []),
              { label: "Address", name: "address", type: "textarea", value: employee?.address ?? "" },
              { label: "Notes", name: "notes", type: "textarea", value: employee?.notes ?? "" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
