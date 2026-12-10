import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { activeStatus } from "@/lib/enums"
import { inventoryApi } from "@/services/resources"

/* Wireframe 35 — supplier directory. */
export default function SuppliersPage() {
  const page = useLoad(["suppliers"], inventoryApi.suppliers)

  return (
    <QueryView query={page}>
      {(suppliers) => (
        <Screen
          section="Inventory"
          title="Suppliers"
          subtitle="Supplier directory"
          actions={<ActionButton label="Add supplier" to="/inventory/suppliers/new" />}
        >
          <TableCard
            title="Suppliers"
            rows={suppliers}
            columns={[
              { key: "supplierName", header: "Name" },
              { key: "contactPerson", header: "Contact" },
              { key: "phone", header: "Phone" },
              { key: "isActive", header: "Status", format: (value) => <StatusBadge status={activeStatus(value)} /> },
            ]}
            rowLink={(row) => `/inventory/suppliers/${row.supplierId}`}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
