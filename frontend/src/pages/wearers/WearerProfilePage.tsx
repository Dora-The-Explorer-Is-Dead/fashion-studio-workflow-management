import { ActionButton } from "@/components/shared/ActionButton"
import { DetailList } from "@/components/shared/DetailList"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad, useRouteId } from "@/lib/data"
import { formatDate } from "@/lib/format"
import { useCan } from "@/lib/session"
import { wearersApi } from "@/services/resources"

/* Wireframe 12 — wearer profile. Each measurement is a new record, so history is kept. */
export default function WearerProfilePage() {
  const wearerId = useRouteId("wearerId")!
  const can = useCan()
  const page = useLoad(["wearers", wearerId], async () => {
    const [wearer, measurements] = await Promise.all([wearersApi.get(wearerId), wearersApi.measurements(wearerId)])
    return { wearer, measurements }
  })

  return (
    <QueryView query={page}>
      {({ wearer, measurements }) => (
        <Screen
          section="Wearers"
          title="Wearer profile"
          subtitle={`${wearer.fullName} · Measurement history`}
          actions={
            can("sales") && (
              <>
                <ActionButton label="Edit wearer" to={`/wearers/${wearerId}/edit`} variant="outline" />
                <ActionButton label="New measurement" to={`/wearers/${wearerId}/measurements/new`} />
              </>
            )
          }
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
            emptyMessage="No measurements recorded"
            columns={[
              { key: "measurementDate", header: "Date", format: (value) => formatDate(value) },
              { key: "chest", header: "Chest" },
              { key: "waist", header: "Waist" },
              { key: "hip", header: "Hip" },
              { key: "shoulder", header: "Shoulder" },
              { key: "sleeveLength", header: "Sleeve" },
              { key: "shirtLength", header: "Length" },
              { key: "notes", header: "Notes" },
            ]}
          />
        </Screen>
      )}
    </QueryView>
  )
}
