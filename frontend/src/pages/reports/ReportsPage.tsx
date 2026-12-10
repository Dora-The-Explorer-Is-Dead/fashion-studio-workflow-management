import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { reports } from "@/services/mock/reports"

/*
 * Wireframe 44 — reports.
 *
 * BACKEND: NO ENDPOINT YET. Each report is one existing database view; its
 * exact name is in the `view` column of mock/reports.ts. A generic
 * GET /api/reports/:view (whitelisting those five names) would serve them all.
 */
export default function ReportsPage() {
  return (
    <Screen
      section="Reports"
      title="Reports"
      subtitle="Operational and financial reporting"
      actions={<ActionButton label="View report" />}
    >
      <TableCard
        title="Available reports"
        rows={reports}
        columns={[
          { key: "name", header: "Report" },
          { key: "source", header: "Source" },
          { key: "view", header: "Database view" },
        ]}
      />
    </Screen>
  )
}
