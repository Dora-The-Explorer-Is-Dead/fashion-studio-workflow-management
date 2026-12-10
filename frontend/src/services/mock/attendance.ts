/**
 * NO ENDPOINT YET. Table employee_attendance.
 * checkIn / checkOut are TIMESTAMPTZ (10:00 Karachi = 05:00Z), rendered with
 * formatTime(). A "present" record needs checkIn; other statuses need both null.
 */
import type { AttendanceRecord } from "@/services/types"

export const attendance: AttendanceRecord[] = [
  {
    attendanceId: 1,
    employeeId: 1,
    employeeName: "Ahmed Khan",
    attendanceDate: "2026-12-05",
    checkIn: "2026-12-05T05:00:00.000Z",
    checkOut: null,
    attendanceStatus: "present",
    notes: null,
  },
  {
    attendanceId: 2,
    employeeId: 2,
    employeeName: "Bilal Ali",
    attendanceDate: "2026-12-05",
    checkIn: "2026-12-05T05:15:00.000Z",
    checkOut: null,
    attendanceStatus: "present",
    notes: null,
  },
]
