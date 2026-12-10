import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatDateTime } from "@/lib/format"
import { auditRecords } from "@/services/mock/administration"

/*
 * Wireframe 47 — audit log.
 *
 * BACKEND: NO ENDPOINT YET. Rows of table audit_log, written automatically by
 * the trg_audit_* triggers (orders, dresses, payments, payroll, inventory,
 * deliveries, users...). The acting user is attributed through
 * set_config('app.user_id', ...) in each transaction, as auth.service.ts
 * already does on login — every write endpoint must do the same or audit rows
 * will have no user. recordId is the changed row's key as JSONB.
 */
export default function AuditLogPage() {
  return (
    <Screen
      section="Administration"
      title="Audit log"
      subtitle="Review recorded database changes"
      actions={<ActionButton label="Apply filters" />}
    >
      <TableCard
        title="Audit records"
        rows={auditRecords}
        columns={[
          { key: "changedAt", header: "Time", format: formatDateTime },
          { key: "userName", header: "User", format: (value) => value ?? "System" },
          { key: "tableName", header: "Table" },
          { key: "action", header: "Action" },
          { key: "recordId", header: "Record", format: (value) => Object.values(value).join(", ") },
        ]}
        searchable
      />
    </Screen>
  )
}
