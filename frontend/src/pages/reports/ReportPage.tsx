import { useParams } from "react-router-dom"

import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { formatAmount, formatDate, formatOrderRef } from "@/lib/format"
import { reportsApi } from "@/services/resources"
import type { ReportRow } from "@/services/types"
import NotFoundPage from "@/pages/NotFoundPage"
import { REPORTS, type Report, type ReportColumn } from "@/pages/reports/reports"

const FORMATS: Record<Exclude<ReportColumn["as"], "status" | undefined>, (value: ReportRow[string]) => string> = {
  date: (value) => formatDate(value as string | null),
  money: (value) => (value === null ? "—" : formatAmount(value as number)),
  order: (value) => formatOrderRef(value as number),
}

/* One report. Route: /reports/:report */
export default function ReportPage() {
  const { report: path } = useParams()
  const report = REPORTS.find((item) => item.path === path)
  return report ? <ReportTable report={report} /> : <NotFoundPage />
}

function ReportTable({ report }: { report: Report }) {
  const page = useLoad(["reports", report.path], () => reportsApi.rows(report.path))

  return (
    <QueryView query={page}>
      {(rows) => (
        <Screen
          section="Reports"
          title={report.name}
          subtitle={`Database view ${report.view}`}
          actions={<ActionButton label="All reports" to="/reports" variant="outline" />}
        >
          <TableCard<ReportRow>
            title={report.name}
            rows={rows}
            columns={report.columns.map(({ key, header, as }) =>
              as === "status" ? { key, header, as } : { key, header, format: as && FORMATS[as] },
            )}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
