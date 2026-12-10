import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { ATTENDANCE_STATUS_LABELS, toOptions } from "@/lib/enums"

/*
 * Wireframe 30 — attendance editor.
 *
 * BACKEND: NO ENDPOINT YET (table employee_attendance). Body:
 *   employeeId, attendanceDate "YYYY-MM-DD", attendanceStatus, notes,
 *   checkIn / checkOut as TIMESTAMPTZ — NOT the bare "10:00" the time inputs
 *   give. Combine them: toApiTimestamp(attendanceDate, checkIn) in lib/format
 *   -> "2026-12-05T10:00:00+05:00".
 * Rules (schema CHECKs):
 *   status "present" REQUIRES checkIn;
 *   any other status requires checkIn AND checkOut to be null;
 *   checkOut must be after checkIn.
 * So send null for both times when the status is absent / leave / holiday.
 */
export default function AttendanceEditorPage() {
  return (
    <Screen
      section="Attendance"
      title="Attendance editor"
      subtitle="Ahmed Khan · 05 Dec"
      actions={<ActionButton label="Save attendance" to="/attendance" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Date", name: "attendanceDate", type: "date", value: "2026-12-05", required: true },
          { label: "Status", name: "attendanceStatus", type: "select", required: true, options: toOptions(ATTENDANCE_STATUS_LABELS) },
          { label: "Check in", name: "checkIn", type: "time", value: "10:00", hint: "Required when present" },
          { label: "Check out", name: "checkOut", type: "time", value: "21:30" },
          { label: "Notes", name: "notes", value: "Overtime approved" },
        ]}
      />
    </Screen>
  )
}
