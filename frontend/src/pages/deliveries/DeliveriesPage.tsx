import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { DELIVERY_METHOD_LABELS } from "@/lib/enums"
import { formatDate, formatDeliveryRef, formatOrderRef } from "@/lib/format"
import { deliveries } from "@/services/mock/deliveries"

/*
 * Wireframe 40 — delivery queue.
 *
 * BACKEND: NO ENDPOINT YET (tables delivery, delivery_item; view
 * v_delivery_summary, whose delivery_health is a richer status than
 * delivery_status). Expected: GET /api/deliveries returning Delivery[].
 * Ids are integers; "DEL-001" / "ORD-001" are formatted for display.
 */
export default function DeliveriesPage() {
  return (
    <Screen
      section="Deliveries"
      title="Delivery queue"
      subtitle="Manage dispatch and customer pickups"
      actions={<ActionButton label="New delivery" to="/deliveries/new" />}
    >
      <TableCard
        title="Deliveries"
        rows={deliveries}
        columns={[
          { key: "deliveryId", header: "Delivery", format: formatDeliveryRef },
          { key: "orderId", header: "Order", format: formatOrderRef },
          { key: "deliveryMethod", header: "Method", format: (value) => DELIVERY_METHOD_LABELS[value] },
          { key: "scheduledDate", header: "Scheduled", format: (value) => formatDate(value, { withYear: false }) },
          { key: "deliveryStatus", header: "Status", as: "status" },
        ]}
        rowLink={(row) => `/deliveries/${row.deliveryId}`}
      />
    </Screen>
  )
}
