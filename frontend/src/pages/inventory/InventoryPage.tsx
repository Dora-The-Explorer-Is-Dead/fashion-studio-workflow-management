import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatAmount } from "@/lib/format"
import { materials } from "@/services/mock/inventory"

/*
 * Wireframe 31 — stock register.
 *
 * BACKEND: NO ENDPOINT YET. Expected: GET /api/materials returning rows of view
 * v_inventory_stock (MaterialStock in services/types.ts). Stock is computed
 * by that view from the transaction history; nothing on the material row
 * stores it. stockStatus is "in_stock" | "low_stock" | "out_of_stock" |
 * "negative_stock". Rows link by integer materialId, not the material code.
 */
export default function InventoryPage() {
  return (
    <Screen
      section="Inventory"
      title="Materials"
      subtitle="Stock balances and reorder alerts"
      actions={
        <>
          <ActionButton label="Suppliers" to="/inventory/suppliers" variant="outline" />
          <ActionButton label="Add material" to="/inventory/materials/new" />
        </>
      }
    >
      <TableCard
        title="Stock register"
        rows={materials}
        columns={[
          { key: "materialCode", header: "Code" },
          { key: "materialName", header: "Material" },
          { key: "availableStock", header: "Available", format: (value, row) => `${formatAmount(value)} ${row.unitOfMeasure}` },
          { key: "reorderLevel", header: "Reorder", format: (value, row) => `${formatAmount(value)} ${row.unitOfMeasure}` },
          { key: "stockStatus", header: "Health", as: "status" },
        ]}
        rowLink={(row) => `/inventory/materials/${row.materialId}`}
        searchable
      />
    </Screen>
  )
}
