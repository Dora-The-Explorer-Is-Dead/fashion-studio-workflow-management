import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { formatAmount } from "@/lib/format"
import { inventoryApi } from "@/services/resources"

/* Wireframe 31 — stock register: view v_inventory_stock. */
export default function InventoryPage() {
  const page = useLoad(["materials"], inventoryApi.materials)

  return (
    <QueryView query={page}>
      {(materials) => (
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
            rows={materials.map((material) => ({
              ...material,
              health: material.isActive ? material.stockStatus : "inactive",
            }))}
            columns={[
              { key: "materialCode", header: "Code" },
              { key: "materialName", header: "Material" },
              { key: "category", header: "Category" },
              { key: "availableStock", header: "Available", format: (value, row) => `${formatAmount(value)} ${row.unitOfMeasure}` },
              { key: "reorderLevel", header: "Reorder", format: (value, row) => `${formatAmount(value)} ${row.unitOfMeasure}` },
              { key: "health", header: "Health", as: "status" },
            ]}
            rowLink={(row) => `/inventory/materials/${row.materialId}`}
            filters={["category", "health"]}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
