import { ActionButton } from "@/components/shared/ActionButton"
import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { DetailList } from "@/components/shared/DetailList"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { INVENTORY_TRANSACTION_LABELS, STOCK_INCREASING, statusLabel } from "@/lib/enums"
import { formatAmount, formatDateTime } from "@/lib/format"
import { inventoryApi } from "@/services/resources"

/*
 * Wireframe 32 — material details. Route: /inventory/materials/:materialId
 * Transactions can never be edited or deleted (trg_validate_inventory_transaction).
 */
export default function MaterialDetailsPage() {
  const materialId = useRouteId("materialId")!
  const action = useAction()
  const page = useLoad(["materials", materialId], async () => {
    const [material, transactions] = await Promise.all([
      inventoryApi.material(materialId),
      inventoryApi.transactions({ materialId }),
    ])
    return { material, transactions }
  })

  return (
    <QueryView query={page}>
      {({ material, transactions }) => (
        <Screen
          section="Inventory"
          title="Material details"
          subtitle={`${material.materialCode} · ${material.materialName} · ${statusLabel(material.stockStatus)}`}
          actions={
            <>
              <ConfirmButton
                label="Delete"
                title={`Delete ${material.materialName}?`}
                description="Only materials without transactions can be deleted. Make others inactive instead."
                disabled={action.busy}
                onConfirm={() =>
                  action.run(() => inventoryApi.removeMaterial(materialId), { success: "Material deleted", to: "/inventory" })
                }
              />
              <ActionButton label="Edit material" to={`/inventory/materials/${materialId}/edit`} variant="outline" />
              <ActionButton label="Record transaction" to={`/inventory/materials/${materialId}/transaction`} />
            </>
          }
        >
          <DetailList
            items={[
              { label: "Available stock", value: `${formatAmount(material.availableStock)} ${material.unitOfMeasure}` },
              { label: "Reorder level", value: `${formatAmount(material.reorderLevel)} ${material.unitOfMeasure}` },
              { label: "Below reorder level by", value: formatAmount(material.quantityBelowThreshold) },
              { label: "Colour", value: material.colour ?? "—" },
              { label: "Category", value: material.category },
              { label: "Description", value: material.description ?? "—" },
            ]}
          />
          <TableCard
            title="Transaction history"
            rows={transactions}
            emptyMessage="No transactions yet. Start with the opening stock."
            columns={[
              { key: "transactionDate", header: "Date", format: formatDateTime },
              { key: "transactionType", header: "Type", format: (value) => INVENTORY_TRANSACTION_LABELS[value] },
              {
                key: "quantity",
                header: "Quantity",
                format: (value, row) => `${STOCK_INCREASING.has(row.transactionType) ? "+" : "−"}${formatAmount(value)}`,
              },
              { key: "unitCost", header: "Unit cost", format: (value) => (value === null ? "—" : formatAmount(value)) },
              { key: "supplierName", header: "Supplier / dress", format: (value, row) => value ?? row.dressName ?? "—" },
              { key: "referenceNumber", header: "Reference" },
            ]}
          />
          <RuleNote text="The ledger is append-only. Correct a mistake with an adjustment transaction." />
        </Screen>
      )}
    </QueryView>
  )
}
