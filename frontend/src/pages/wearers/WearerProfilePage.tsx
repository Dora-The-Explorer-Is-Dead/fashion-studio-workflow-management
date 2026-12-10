import { ActionButton } from "@/components/shared/ActionButton"
import { DetailList } from "@/components/shared/DetailList"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatDate } from "@/lib/format"
import { measurements, wearers } from "@/services/mock/wearers"

/*
 * Wireframe 12 — wearer profile. Route: /wearers/:wearerId
 *
 * BACKEND:
 *   wearersApi.get(wearerId)           ->  GET /api/wearers/:id               (data.wearer)
 *   wearersApi.measurements(wearerId)  ->  GET /api/wearers/:id/measurements  (newest first)
 *   Measurements need role admin, manager, sales or production.
 *
 * Every measurement field is nullable (only one is required per record);
 * empty cells render "—". measurementDate is a DATE: use formatDate().
 * Fixed here: sleeve length and shirt length were missing from the table.
 */
export default function WearerProfilePage() {
  const wearer = wearers[0]
  const size = (value: number | null) => (value === null ? "—" : String(value))

  return (
    <Screen
      section="Wearers"
      title="Wearer profile"
      subtitle={`${wearer.fullName} · Measurement history`}
      actions={<ActionButton label="New measurement" to={`/wearers/${wearer.wearerId}/measurements/new`} />}
    >
      <DetailList
        items={[
          { label: "Full name", value: wearer.fullName },
          { label: "Notes", value: wearer.notes ?? "—" },
        ]}
      />
      <TableCard
        title="Body measurements"
        rows={measurements}
        columns={[
          { key: "measurementDate", header: "Date", format: (value) => formatDate(value) },
          { key: "chest", header: "Chest", format: size },
          { key: "waist", header: "Waist", format: size },
          { key: "hip", header: "Hip", format: size },
          { key: "shoulder", header: "Shoulder", format: size },
          { key: "sleeveLength", header: "Sleeve", format: size },
          { key: "shirtLength", header: "Length", format: size },
        ]}
      />
    </Screen>
  )
}
