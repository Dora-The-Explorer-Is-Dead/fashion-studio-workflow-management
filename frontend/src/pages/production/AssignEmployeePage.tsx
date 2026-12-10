import { useState } from "react"

import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { COMPENSATION_TYPE_LABELS } from "@/lib/enums"
import { employeesApi, productionApi } from "@/services/resources"

/*
 * Wireframe 22 — assign employee. Route: /production/stages/:dressStageId/assign
 * The pay type comes from the employee's record. Piece-rate work needs an
 * agreed payment, which becomes a piece earning on payroll when completed.
 */
export default function AssignEmployeePage() {
  const dressStageId = useRouteId("dressStageId")!
  const [employeeId, setEmployeeId] = useState("")
  const page = useLoad(["production", "assign", dressStageId], async () => {
    const [stage, employees] = await Promise.all([productionApi.stage(dressStageId), employeesApi.list()])
    return { stage, employees: employees.filter((employee) => employee.isActive) }
  })

  return (
    <QueryView query={page}>
      {({ stage, employees }) => {
        const employee = employees.find((item) => String(item.employeeId) === employeeId)
        const pieceRate = employee?.compensationType === "piece_rate"

        return (
          <FormScreen
            section="Production"
            title="Assign employee"
            subtitle={`${stage.stageName} · ${stage.dressName}`}
            submitLabel="Assign"
            success="Employee assigned"
            onSubmit={async (values) => {
              await productionApi.assign(dressStageId, {
                employeeId: Number(values.required("employeeId")),
                agreedPiecePayment: values.number("agreedPiecePayment"),
                notes: values.text("notes"),
              })
              return `/production/stages/${dressStageId}`
            }}
          >
            <FormCard
              fields={[
                {
                  label: "Employee",
                  name: "employeeId",
                  type: "select",
                  required: true,
                  onChange: setEmployeeId,
                  hint: employee && `Pay type: ${COMPENSATION_TYPE_LABELS[employee.compensationType]}`,
                  options: [
                    { value: "", label: "Choose an employee" },
                    ...employees.map((item) => ({
                      value: String(item.employeeId),
                      label: `${item.fullName} · ${item.jobTitle}`,
                    })),
                  ],
                },
                ...(pieceRate
                  ? [
                      {
                        label: "Agreed piece payment (Rs.)",
                        name: "agreedPiecePayment",
                        type: "number" as const,
                        required: true,
                        min: 0.01,
                        step: 0.01,
                        hint: "Locked once work starts",
                      },
                    ]
                  : []),
                { label: "Notes", name: "notes", type: "textarea" },
              ]}
            />
          </FormScreen>
        )
      }}
    </QueryView>
  )
}
