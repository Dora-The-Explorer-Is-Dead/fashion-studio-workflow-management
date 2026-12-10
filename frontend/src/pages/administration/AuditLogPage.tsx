import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { formatDateTime } from "@/lib/format"
import { adminApi } from "@/services/resources"

const show = (value: unknown) =>
  value === null ? "empty" : typeof value === "object" ? JSON.stringify(value) : String(value)

/** What changed: "order_status: draft → confirmed". */
function describeChange(oldData: Record<string, unknown> | null, newData: Record<string, unknown> | null): string {
  if (!oldData) return "Created"
  if (!newData) return "Deleted"
  const changes = Object.keys(newData)
    .filter((key) => show(oldData[key]) !== show(newData[key]))
    .map((key) => `${key}: ${show(oldData[key])} → ${show(newData[key])}`)
  // Password hashes are left out of the log by the trigger.
  return changes.join("\n") || "Password changed"
}

/*
 * Wireframe 47 — audit log. Rows are written by the trg_audit_* triggers, not
 * by the backend, which only tells PostgreSQL who is signed in (app.user_id).
 */
export default function AuditLogPage() {
  const page = useLoad(["audit-log"], adminApi.auditLog)

  return (
    <QueryView query={page}>
      {(records) => (
        <Screen section="Administration" title="Audit log" subtitle="The latest 500 changes, recorded by database triggers">
          <TableCard
            title="Audit records"
            rows={records}
            columns={[
              { key: "changedAt", header: "Time", format: formatDateTime },
              { key: "userName", header: "User", format: (value) => value ?? "System" },
              { key: "tableName", header: "Table" },
              { key: "recordId", header: "Record", format: (value) => Object.values(value).join(", ") },
              { key: "action", header: "Action" },
              {
                key: "newData",
                header: "Change",
                format: (value, row) => (
                  <span className="block max-w-md text-xs break-words whitespace-pre-line">
                    {describeChange(row.oldData, value)}
                  </span>
                ),
              },
            ]}
            filters={["tableName", "action"]}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
