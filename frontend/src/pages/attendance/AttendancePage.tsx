import { useSearchParams } from "react-router-dom"

import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { Input } from "@/components/ui/input"
import { useLoad } from "@/lib/data"
import { formatDate, formatTime, todayApiDate } from "@/lib/format"
import { attendanceApi } from "@/services/resources"

/* Wireframe 29 — daily attendance. Hours come from v_employee_attendance_summary. */
export default function AttendancePage() {
  const [params, setParams] = useSearchParams()
  const date = params.get("date") ?? todayApiDate()
  const page = useLoad(["attendance", date], () => attendanceApi.list({ dateFrom: date, dateTo: date }))

  return (
    <QueryView query={page}>
      {(records) => (
        <Screen
          section="Attendance"
          title="Daily attendance"
          subtitle={`${formatDate(date)} · Karachi time`}
          actions={<ActionButton label="Record attendance" to={`/attendance/record?date=${date}`} />}
        >
          <TableCard
            title="Attendance register"
            rows={records}
            emptyMessage="No attendance recorded for this day"
            toolbar={
              <Input
                type="date"
                aria-label="Date"
                className="w-40"
                value={date}
                onChange={(event) => event.target.value && setParams({ date: event.target.value })}
              />
            }
            columns={[
              { key: "fullName", header: "Employee" },
              { key: "attendanceStatus", header: "Status", as: "status" },
              { key: "checkIn", header: "Check in", format: formatTime },
              {
                key: "checkOut",
                header: "Check out",
                format: (value, row) => (row.recordStatus === "incomplete" ? "Still in" : formatTime(value)),
              },
              { key: "regularHours", header: "Regular hours" },
              { key: "overtimeHours", header: "Overtime hours" },
            ]}
            rowLink={(row) => `/attendance/${row.attendanceId}`}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
