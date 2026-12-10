import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { DELIVERY_METHOD_LABELS, toOptions } from "@/lib/enums"
import { TableCard } from "@/components/shared/TableCard"
import { selectableDresses } from "@/services/mock/deliveries"

/*
 * Wireframe 41 — create delivery.
 *
 * BACKEND: NO ENDPOINT YET (tables delivery + delivery_item). Body:
 *   orderId, deliveryMethod "pickup" | "domestic" | "international",
 *   recipientName (required), recipientPhone, deliveryAddress,
 *   deliveryCharge >= 0, scheduledDate "YYYY-MM-DD", notes,
 *   plus the chosen dress ids for delivery_item.
 * Rules: deliveryAddress is REQUIRED unless pickup. Triggers
 * fn_validate_delivery / fn_validate_delivery_item add more (e.g. the dresses
 * must belong to the same order).
 * Fixed here: "International" was missing from the method list.
 */
export default function CreateDeliveryPage() {
  return (
    <Screen
      section="Deliveries"
      title="Create delivery"
      subtitle="ORD-001 · Select dresses"
      actions={<ActionButton label="Save delivery" to="/deliveries" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Method", name: "deliveryMethod", type: "select", value: "domestic", required: true, options: toOptions(DELIVERY_METHOD_LABELS) },
          { label: "Recipient name", name: "recipientName", value: "Ayesha Ahmed", required: true, maxLength: 100 },
          { label: "Recipient phone", name: "recipientPhone", type: "tel", value: "03000000001", maxLength: 20 },
          { label: "Address", name: "deliveryAddress", value: "Karachi", hint: "Required unless pickup" },
          { label: "Customer charge", name: "deliveryCharge", type: "number", value: "0", min: 0, step: 0.01, hint: "Added to the order total" },
          { label: "Scheduled date", name: "scheduledDate", type: "date", value: "2026-12-07" },
        ]}
      />
      <TableCard
        title="Select dresses"
        rows={selectableDresses}
        columns={[
          { key: "dressName", header: "Dress" },
          { key: "dressStatus", header: "Status", as: "status" },
          { key: "include", header: "Include", as: "checkbox" },
        ]}
      />
    </Screen>
  )
}
