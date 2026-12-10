import { ActionButton } from "@/components/shared/ActionButton"
import { DetailList } from "@/components/shared/DetailList"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { DELIVERY_METHOD_LABELS, DELIVERY_STATUS_LABELS } from "@/lib/enums"
import { formatDeliveryRef, formatMoney } from "@/lib/format"
import { deliveries, includedDresses } from "@/services/mock/deliveries"

/*
 * Wireframe 42 — delivery details. Route: /deliveries/:deliveryId
 *
 * BACKEND: NO ENDPOINT YET. Expected: GET /api/deliveries/:id -> Delivery plus
 * its dresses (from delivery_item joined to dress).
 * deliveryCharge is billed to the customer and counts toward the ORDER TOTAL
 * in v_order_payment_summary; courierCost is the studio's own expense.
 * "Dispatch" only makes sense for domestic / international: a pickup can never
 * be dispatched (schema CHECK chk_pickup_details).
 */
export default function DeliveryDetailsPage() {
  const delivery = deliveries[0]

  return (
    <Screen
      section="Deliveries"
      title="Delivery details"
      subtitle={`${formatDeliveryRef(delivery.deliveryId)} · ${DELIVERY_STATUS_LABELS[delivery.deliveryStatus]}`}
      actions={
        delivery.deliveryMethod !== "pickup" && (
          <ActionButton label="Dispatch" to={`/deliveries/${delivery.deliveryId}/dispatch`} />
        )
      }
    >
      <DetailList
        items={[
          { label: "Recipient", value: delivery.recipientName },
          { label: "Method", value: DELIVERY_METHOD_LABELS[delivery.deliveryMethod] },
          { label: "Customer charge", value: formatMoney(delivery.deliveryCharge) },
          { label: "Courier cost", value: delivery.courierCost === null ? "Not dispatched" : formatMoney(delivery.courierCost) },
        ]}
      />
      <TableCard
        title="Included dresses"
        rows={includedDresses}
        columns={[
          { key: "dressName", header: "Dress" },
          { key: "dressStatus", header: "Production status", as: "status" },
        ]}
      />
    </Screen>
  )
}
