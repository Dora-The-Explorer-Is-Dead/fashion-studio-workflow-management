import { useState } from "react"

import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { INVENTORY_TRANSACTION_LABELS, STOCK_INCREASING, toOptions } from "@/lib/enums"
import { formatAmount, formatOrderRef } from "@/lib/format"
import { dressesApi, inventoryApi } from "@/services/resources"
import type { InventoryTransactionType } from "@/services/types"

/*
 * Wireframe 34 — stock transaction. Route: /inventory/materials/:materialId/transaction
 * sp_record_inventory_transaction refuses to let stock go negative and warns
 * when it reaches the reorder level. Only the fields each type allows are shown.
 */
export default function StockTransactionPage() {
  const materialId = useRouteId("materialId")!
  const [type, setType] = useState<InventoryTransactionType>("purchase")
  const page = useLoad(["materials", materialId, "transaction"], async () => {
    const [material, suppliers, dresses] = await Promise.all([
      inventoryApi.material(materialId),
      inventoryApi.suppliers(),
      dressesApi.list(),
    ])
    return {
      material,
      suppliers: suppliers.filter((supplier) => supplier.isActive),
      dresses: dresses.filter((dress) => dress.dressStatus !== "cancelled"),
    }
  })

  const needsSupplier = type === "purchase" || type === "supplier_return"
  const needsDress = type === "consumption" || type === "production_return"

  return (
    <QueryView query={page}>
      {({ material, suppliers, dresses }) => (
        <FormScreen
          section="Inventory"
          title="Stock transaction"
          subtitle={`${material.materialName} · Available ${formatAmount(material.availableStock)} ${material.unitOfMeasure}`}
          submitLabel="Record transaction"
          onSubmit={async (values) => {
            await inventoryApi.record({
              materialId,
              transactionType: type,
              quantity: Number(values.required("quantity")),
              supplierId: values.number("supplierId"),
              dressId: values.number("dressId"),
              unitCost: values.number("unitCost"),
              referenceNumber: values.text("referenceNumber"),
              notes: values.text("notes"),
            })
            return `/inventory/materials/${materialId}`
          }}
        >
          <FormCard
            fields={[
              {
                label: "Transaction type",
                name: "transactionType",
                type: "select",
                value: type,
                onChange: (value) => setType(value as InventoryTransactionType),
                options: toOptions(INVENTORY_TRANSACTION_LABELS),
              },
              {
                label: `Quantity (${material.unitOfMeasure})`,
                name: "quantity",
                type: "number",
                required: true,
                min: 0.001,
                step: 0.001,
                hint: STOCK_INCREASING.has(type) ? "Adds to stock" : "Removes from stock",
              },
              {
                label: "Unit cost (Rs.)",
                name: "unitCost",
                type: "number",
                required: type === "purchase",
                min: 0,
                step: 0.01,
                hint: needsDress ? "Needed for this dress's material cost" : undefined,
              },
              ...(needsSupplier
                ? [
                    {
                      label: "Supplier",
                      name: "supplierId",
                      type: "select" as const,
                      required: true,
                      options: [
                        { value: "", label: "Choose a supplier" },
                        ...suppliers.map((supplier) => ({ value: String(supplier.supplierId), label: supplier.supplierName })),
                      ],
                    },
                  ]
                : []),
              ...(needsDress || type === "wastage"
                ? [
                    {
                      label: needsDress ? "Dress" : "Dress (optional)",
                      name: "dressId",
                      type: "select" as const,
                      required: needsDress,
                      options: [
                        { value: "", label: needsDress ? "Choose a dress" : "None" },
                        ...dresses.map((dress) => ({
                          value: String(dress.dressId),
                          label: `${dress.dressName} · ${formatOrderRef(dress.orderId)} · ${dress.wearerName}`,
                        })),
                      ],
                    },
                  ]
                : []),
              { label: "Reference", name: "referenceNumber", maxLength: 150 },
              { label: "Notes", name: "notes", type: "textarea" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
