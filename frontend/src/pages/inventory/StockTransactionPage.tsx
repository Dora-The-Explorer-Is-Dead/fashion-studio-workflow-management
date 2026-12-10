import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { INVENTORY_TRANSACTION_LABELS, toOptions } from "@/lib/enums"
import { suppliers } from "@/services/mock/inventory"
import { orderDetail } from "@/services/mock/orders"

/*
 * Wireframe 34 — stock transaction. Route: /inventory/materials/:materialId/transaction
 *
 * BACKEND: NO ENDPOINT YET. Write through procedure
 *   sp_record_inventory_transaction(material_id, transaction_type, quantity,
 *     supplier_id, dress_id, unit_cost, reference_number, notes)
 * Body: materialId (from the URL), transactionType, quantity, supplierId,
 * dressId, unitCost, referenceNumber, notes.
 *
 * RULES (schema CHECKs) — enforce in the form, the API will only say 500:
 *   quantity       always > 0; the TYPE gives the direction
 *   supplierId     REQUIRED for purchase / supplier_return, FORBIDDEN otherwise
 *   dressId        REQUIRED for consumption / production_return,
 *                  optional for wastage, FORBIDDEN otherwise
 *   unitCost       REQUIRED for purchase, >= 0
 *
 * Fixed here: the type list offered "Return" and "Adjustment", which each map
 * to two database types, and lacked opening_stock and wastage. Supplier was
 * free text; it is now a supplierId select.
 */
export default function StockTransactionPage() {
  return (
    <Screen
      section="Inventory"
      title="Stock transaction"
      subtitle="Pure Silk · Available 7.5 m"
      actions={<ActionButton label="Record transaction" to="/inventory/materials/1" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Transaction type", name: "transactionType", type: "select", value: "purchase", required: true, options: toOptions(INVENTORY_TRANSACTION_LABELS) },
          { label: "Quantity", name: "quantity", type: "number", value: "10", required: true, min: 0.001, step: 0.001, hint: "Always positive; the type sets the direction" },
          {
            label: "Supplier",
            name: "supplierId",
            type: "select",
            hint: "Purchases and supplier returns only",
            options: [{ value: "", label: "None" }, ...suppliers.map((supplier) => ({ value: String(supplier.supplierId), label: supplier.supplierName }))],
          },
          {
            label: "Dress (if applicable)",
            name: "dressId",
            type: "select",
            hint: "Required for consumption and returns from production",
            options: [{ value: "", label: "None" }, ...orderDetail.dresses.map((dress) => ({ value: String(dress.dressId), label: dress.dressName }))],
          },
          { label: "Unit cost (Rs.)", name: "unitCost", type: "number", value: "1200", min: 0, step: 0.01, hint: "Required for purchases" },
          { label: "Reference", name: "referenceNumber", value: "INV-002", maxLength: 150 },
        ]}
      />
    </Screen>
  )
}
