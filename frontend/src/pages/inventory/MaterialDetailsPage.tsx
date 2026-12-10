import { ActionButton } from "@/components/shared/ActionButton"
import { DetailList } from "@/components/shared/DetailList"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { INVENTORY_TRANSACTION_LABELS, STOCK_INCREASING } from "@/lib/enums"
import { formatAmount } from "@/lib/format"
import { materials, transactions } from "@/services/mock/inventory"

/*
 * Wireframe 32 — material details. Route: /inventory/materials/:materialId
 *
 * BACKEND: NO ENDPOINT YET. Expected:
 *   GET /api/materials/:id                -> MaterialStock (from v_inventory_stock)
 *   GET /api/materials/:id/transactions   -> InventoryTransaction[]
 *
 * quantity is always POSITIVE in the database. The +/- shown here is derived
 * from the type via STOCK_INCREASING; never store or send a signed quantity.
 */
export default function MaterialDetailsPage() {
  const material = materials[0]
  const unit = material.unitOfMeasure

  return (
    <Screen
      section="Inventory"
      title="Material details"
      subtitle={`${material.materialCode} · ${material.materialName}`}
      actions={
        <>
          <ActionButton label="Edit material" to={`/inventory/materials/${material.materialId}/edit`} variant="outline" />
          <ActionButton label="Record transaction" to={`/inventory/materials/${material.materialId}/transaction`} />
        </>
      }
    >
      <DetailList
        items={[
          { label: "Available stock", value: `${formatAmount(material.availableStock)} ${unit}` },
          { label: "Reorder level", value: `${formatAmount(material.reorderLevel)} ${unit}` },
          { label: "Colour", value: material.colour ?? "—" },
          { label: "Category", value: material.category },
        ]}
      />
      <TableCard
        title="Transaction history"
        rows={transactions}
        columns={[
          { key: "transactionType", header: "Type", format: (value) => INVENTORY_TRANSACTION_LABELS[value] },
          {
            key: "quantity",
            header: "Quantity",
            format: (value, row) => `${STOCK_INCREASING.has(row.transactionType) ? "+" : "−"}${formatAmount(value)}`,
          },
          { key: "unitCost", header: "Unit cost", format: (value) => (value === null ? "—" : formatAmount(value)) },
          {
            key: "referenceNumber",
            header: "Reference",
            format: (value, row) =>
              value ?? (row.supplierId ? `Supplier #${row.supplierId}` : row.dressId ? `Dress #${row.dressId}` : "—"),
          },
        ]}
      />
    </Screen>
  )
}
