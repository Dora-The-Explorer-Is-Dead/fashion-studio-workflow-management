import { useState } from "react"
import { useSearchParams } from "react-router-dom"

import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { ATTENDANCE_STATUS_LABELS, toOptions } from "@/lib/enums"
import { formatDate, formatTime, toApiTimestamp, todayApiDate } from "@/lib/format"
import { attendanceApi, employeesApi } from "@/services/resources"
import type { AttendanceStatus } from "@/services/types"

/*
 * Wireframe 30 — /attendance/record and /attendance/:attendanceId
 * Payroll is refused while an employee has a day without a check-out.
 */
export default function AttendanceEditorPage() {
  const attendanceId = useRouteId("attendanceId")
  const [params] = useSearchParams()
  const [chosenStatus, setStatus] = useState<AttendanceStatus | null>(null)
  const page = useLoad(["attendance", attendanceId, "edit"], async () => {
    const [record, employees] = await Promise.all([
      attendanceId ? attendanceApi.get(attendanceId) : null,
      employeesApi.list(),
    ])
    return { record, employees: employees.filter((employee) => employee.isActive) }
  })

  return (
    <QueryView query={page}>
      {({ record, employees }) => {
        const status = chosenStatus ?? record?.attendanceStatus ?? "present"

        return (
          <FormScreen
            section="Attendance"
            title={record ? "Edit attendance" : "Record attendance"}
            subtitle={record ? `${record.fullName} · ${formatDate(record.attendanceDate)}` : "Karachi time"}
            submitLabel="Save attendance"
            success="Attendance saved"
            onSubmit={async (values) => {
              const date = record?.attendanceDate ?? values.required("attendanceDate")
              const checkIn = values.text("checkIn")
              const checkOut = values.text("checkOut")
              const input = {
                status,
                checkIn: checkIn && toApiTimestamp(date, checkIn),
                checkOut: checkOut && toApiTimestamp(date, checkOut),
                notes: values.text("notes"),
              }
              await (attendanceId
                ? attendanceApi.update(attendanceId, input)
                : attendanceApi.create({ ...input, attendanceDate: date, employeeId: Number(values.required("employeeId")) }))
              return `/attendance?date=${date}`
            }}
          >
            <FormCard
              fields={[
                ...(record
                  ? []
                  : [
                      {
                        label: "Employee",
                        name: "employeeId",
                        type: "select" as const,
                        required: true,
                        options: [
                          { value: "", label: "Choose an employee" },
                          ...employees.map((employee) => ({ value: String(employee.employeeId), label: employee.fullName })),
                        ],
                      },
                      {
                        label: "Date",
                        name: "attendanceDate",
                        type: "date" as const,
                        value: params.get("date") ?? todayApiDate(),
                        required: true,
                      },
                    ]),
                {
                  label: "Status",
                  name: "status",
                  type: "select",
                  value: status,
                  onChange: (value) => setStatus(value as AttendanceStatus),
                  options: toOptions(ATTENDANCE_STATUS_LABELS),
                },
                ...(status === "present"
                  ? [
                      {
                        label: "Check in",
                        name: "checkIn",
                        type: "time" as const,
                        value: record?.checkIn ? formatTime(record.checkIn) : "10:00",
                        required: true,
                      },
                      {
                        label: "Check out",
                        name: "checkOut",
                        type: "time" as const,
                        value: record?.checkOut ? formatTime(record.checkOut) : "",
                        hint: "After 20:00 counts as overtime",
                      },
                    ]
                  : []),
                { label: "Notes", name: "notes", type: "textarea", value: record?.notes ?? "" },
              ]}
            />
          </FormScreen>
        )
      }}
    </QueryView>
  )
}
