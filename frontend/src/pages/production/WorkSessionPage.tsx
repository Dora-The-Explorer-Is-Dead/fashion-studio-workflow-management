import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { TableCard } from "@/components/shared/TableCard"
import { formatDateTime, formatTime } from "@/lib/format"
import { sessions } from "@/services/mock/production"

/*
 * Wireframe 23 — work session. Route: /production/sessions/:sessionId
 *
 * BACKEND: NO ENDPOINT YET (table employee_work_session).
 *   Start: insert with startedAt = server time. Only ONE open session
 *          (endedAt null) per assignment — a unique index enforces it.
 *   End:   set endedAt (must be after startedAt).
 * Duration is not stored: compute endedAt - startedAt, or now - startedAt for
 * the open session (a 1-second interval timer is enough for "Elapsed").
 */
export default function WorkSessionPage() {
  const current = sessions[0]
  const duration = (start: string, end: string | null) =>
    end ? `${Math.round((new Date(end).getTime() - new Date(start).getTime()) / 60000)} min` : "Active"

  return (
    <Screen
      section="Production"
      title="Work session"
      subtitle="Bilal Ali · Stitching"
      actions={<ActionButton label="End session" to="/production/stages/2" demoSave />}
    >
      <StatCards
        items={[
          { label: "Assignment", value: "Stitching" },
          { label: "Session started", value: formatDateTime(current.startedAt) },
          { label: "Elapsed", value: "00:24:18" },
        ]}
      />
      <TableCard
        title="Session history"
        rows={sessions}
        columns={[
          { key: "startedAt", header: "Start", format: formatTime },
          { key: "endedAt", header: "End", format: (value) => (value ? formatTime(value) : "Active") },
          { key: "sessionId", header: "Duration", format: (_, row) => duration(row.startedAt, row.endedAt) },
        ]}
      />
    </Screen>
  )
}
