import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatTime } from "@/lib/format"
import { attendance } from "@/services/mock/attendance"

/*
 * Wireframe 29 — daily attendance.
 *
 * BACKEND: NO ENDPOINT YET (table employee_attendance; view
 * v_employee_attendance_summary). Expected: GET /api/attendance?date=YYYY-MM-DD
 * returning AttendanceRecord[]. checkIn / checkOut are TIMESTAMPTZ: render
 * with formatTime(), which shows Karachi time whatever the browser's zone.
 */
export default function AttendancePage() {
  return (
    <Screen
      section="Attendance"
      title="Daily attendance"
      subtitle="05 Dec 2026 · Karachi time"
      actions={<ActionButton label="Record attendance" to="/attendance/record" />}
    >
      <TableCard
        title="Attendance register"
        rows={attendance}
        columns={[
          { key: "employeeName", header: "Employee" },
          { key: "attendanceStatus", header: "Status", as: "status" },
          { key: "checkIn", header: "Check in", format: formatTime },
          { key: "checkOut", header: "Check out", format: formatTime },
        ]}
        rowLink={() => "/attendance/record"}
        searchable
      />
    </Screen>
  )
}
