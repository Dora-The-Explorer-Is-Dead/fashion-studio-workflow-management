import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatDate } from "@/lib/format"
import { wearers } from "@/services/mock/wearers"

/*
 * Wireframe 11 — wearer directory.
 *
 * BACKEND: wearersApi.list({ q })  ->  GET /api/wearers?q=   (WRAPPED: data.wearers)
 *   `q` searches the wearer's name only.
 *
 * GAPS:
 *   - The list returns only wearerId, fullName and notes. "Measurement records"
 *     and "Latest date" use extra mock fields; the backend needs a COUNT /
 *     MAX(measurement_date) join, or drop the columns.
 *   - "Add wearer" has no screen. The backend supports it:
 *     wearersApi.create({ fullName, notes? }) -> POST /api/wearers
 *     (fullName 2-100 chars). A two-field editor like CustomerEditorPage is enough.
 */
export default function WearersPage() {
  return (
    <Screen
      section="Wearers"
      title="Wearers"
      subtitle="Manage garment wearers"
      actions={<ActionButton label="Add wearer" />}
    >
      <TableCard
        title="Wearer directory"
        rows={wearers}
        columns={[
          { key: "fullName", header: "Name" },
          { key: "measurementCount", header: "Measurement records" },
          { key: "latestMeasurementDate", header: "Latest date", format: (value) => formatDate(value, { withYear: false }) },
        ]}
        rowLink={(row) => `/wearers/${row.wearerId}`}
        searchable
      />
    </Screen>
  )
}
