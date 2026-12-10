import { useEffect, useState } from "react"

import { ActionButton, CommandButton } from "@/components/shared/ActionButton"
import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { TableCard } from "@/components/shared/TableCard"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { ASSIGNMENT_STATUS_LABELS } from "@/lib/enums"
import { formatAmount, formatDateTime, formatMoney, formatTime } from "@/lib/format"
import { useCan } from "@/lib/session"
import { productionApi } from "@/services/resources"
import type { WorkSession } from "@/services/types"

/*
 * Wireframe 23 — work sessions of one assignment. Route: /production/assignments/:assignmentId
 * The database stamps the times and allows one open session per employee.
 */
export default function WorkSessionPage() {
  const assignmentId = useRouteId("assignmentId")!
  const can = useCan()
  const action = useAction()
  const page = useLoad(["production", "assignment", assignmentId], () => productionApi.assignment(assignmentId))

  return (
    <QueryView query={page}>
      {(assignment) => {
        const current = assignment.sessions.find((session) => session.endedAt === null)
        const status = assignment.assignmentStatus
        const idle = can("production") && !current && (status === "assigned" || status === "in_progress")
        const minutes = assignment.sessions.reduce((sum, session) => sum + (session.minutes ?? 0), 0)

        return (
          <Screen
            section="Production"
            title="Work session"
            subtitle={`${assignment.employeeName} · ${assignment.stageName} · ${assignment.dressName}`}
            actions={
              <>
                <ActionButton label="Stage details" to={`/production/stages/${assignment.dressStageId}`} variant="outline" />
                {idle && (
                  <>
                    <ConfirmButton
                      label="Cancel assignment"
                      title={`Cancel ${assignment.employeeName}'s assignment?`}
                      description="A cancelled assignment earns no piece payment and cannot be reopened."
                      disabled={action.busy}
                      onConfirm={() =>
                        action.run(() => productionApi.setAssignmentStatus(assignmentId, "cancelled"), {
                          success: "Assignment cancelled",
                        })
                      }
                    />
                    <CommandButton
                      variant={status === "in_progress" ? "outline" : "default"}
                      disabled={action.busy}
                      onClick={() => action.run(() => productionApi.startSession(assignmentId), { success: "Work session started" })}
                    >
                      Start session
                    </CommandButton>
                  </>
                )}
                {idle && status === "in_progress" && (
                  <CommandButton
                    disabled={action.busy}
                    onClick={() =>
                      action.run(() => productionApi.setAssignmentStatus(assignmentId, "completed"), {
                        success: "Assignment completed",
                      })
                    }
                  >
                    Complete assignment
                  </CommandButton>
                )}
                {can("production") && current && (
                  <CommandButton
                    disabled={action.busy}
                    onClick={() => action.run(() => productionApi.endSession(assignmentId), { success: "Work session ended" })}
                  >
                    End session
                  </CommandButton>
                )}
              </>
            }
          >
            <StatCards
              items={[
                { label: "Assignment", value: ASSIGNMENT_STATUS_LABELS[status] },
                { label: "Time recorded", value: `${formatAmount(minutes)} min` },
                ...(assignment.agreedPiecePayment === null
                  ? []
                  : [{ label: "Piece payment", value: formatMoney(assignment.agreedPiecePayment) }]),
              ]}
            />
            {current && <Elapsed session={current} />}
            <TableCard
              title="Session history"
              rows={assignment.sessions}
              emptyMessage="No work recorded yet"
              columns={[
                { key: "startedAt", header: "Start", format: formatDateTime },
                { key: "endedAt", header: "End", format: (value) => (value ? formatDateTime(value) : "Working now") },
                { key: "minutes", header: "Duration", format: (value) => (value === null ? "—" : `${formatAmount(value)} min`) },
              ]}
            />
          </Screen>
        )
      }}
    </QueryView>
  )
}

/** Ticking clock for the open session. */
function Elapsed({ session }: { session: WorkSession }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  const seconds = Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000))
  const clock = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
    .map((part) => String(part).padStart(2, "0"))
    .join(":")

  return <StatCards items={[{ label: `Working since ${formatTime(session.startedAt)}`, value: clock }]} />
}
