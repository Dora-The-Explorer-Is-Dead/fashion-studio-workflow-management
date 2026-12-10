import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { screens } from "@/routes/screens"

export default function ScreensPage() {
  return (
    <Screen section="All screens" title="All screens" subtitle="Numbered as in the wireframe PDF">
      <TableCard
        title="Wireframes"
        rows={screens}
        columns={[
          { key: "title", header: "Screen" },
          { key: "number", header: "No." },
          { key: "section", header: "Section" },
        ]}
        rowLink={(row) => row.path}
        searchable
      />
    </Screen>
  )
}
