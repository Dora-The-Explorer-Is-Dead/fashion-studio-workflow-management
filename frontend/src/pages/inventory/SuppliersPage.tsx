import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { suppliers } from "@/services/mock/inventory"

/*
 * Wireframe 35 — supplier directory.
 *
 * BACKEND: NO ENDPOINT YET (table supplier). Expected: GET /api/suppliers
 * returning Supplier[]. isActive is a boolean.
 */
export default function SuppliersPage() {
  return (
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
          { key: "contactPerson", header: "Contact", format: (value) => value ?? "—" },
          { key: "phone", header: "Phone", format: (value) => value ?? "—" },
          { key: "isActive", header: "Status", format: (value) => (value ? "Active" : "Inactive") },
        ]}
        rowLink={(row) => `/inventory/suppliers/${row.supplierId}`}
        searchable
      />
    </Screen>
  )
}
