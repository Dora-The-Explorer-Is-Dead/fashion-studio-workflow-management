import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { formatDate } from "@/lib/format"
import { useCan } from "@/lib/session"
import { wearersApi } from "@/services/resources"

/* Wireframe 11 — wearer directory. */
export default function WearersPage() {
  const can = useCan()
  const page = useLoad(["wearers"], wearersApi.list)

  return (
    <QueryView query={page}>
      {(wearers) => (
        <Screen
          section="Wearers"
          title="Wearers"
          subtitle="Manage garment wearers"
          actions={can("sales") && <ActionButton label="Add wearer" to="/wearers/new" />}
        >
          <TableCard
            title="Wearer directory"
            rows={wearers}
            columns={[
              { key: "fullName", header: "Name" },
              { key: "measurementCount", header: "Measurement records" },
              { key: "latestMeasurementDate", header: "Latest date", format: (value) => formatDate(value) },
            ]}
            rowLink={(row) => `/wearers/${row.wearerId}`}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
