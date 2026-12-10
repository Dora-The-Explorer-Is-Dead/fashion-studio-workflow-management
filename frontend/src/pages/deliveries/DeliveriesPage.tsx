import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { DELIVERY_METHOD_LABELS, humanize } from "@/lib/enums"
import { formatDate, formatDeliveryRef, formatOrderRef } from "@/lib/format"
import { deliveriesApi } from "@/services/resources"

/* Wireframe 40 — delivery queue: view v_delivery_summary. */
export default function DeliveriesPage() {
  const page = useLoad(["deliveries"], deliveriesApi.list)

  return (
    <QueryView query={page}>
      {(deliveries) => (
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
              { key: "customerName", header: "Customer" },
              { key: "deliveryMethod", header: "Method", format: (value) => DELIVERY_METHOD_LABELS[value] },
              { key: "scheduledDate", header: "Scheduled", format: (value) => formatDate(value) },
              { key: "deliveryStatus", header: "Status", as: "status" },
              { key: "deliveryHealth", header: "Progress", format: humanize },
            ]}
            rowLink={(row) => `/deliveries/${row.deliveryId}`}
            filters={["deliveryMethod", "deliveryStatus"]}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
