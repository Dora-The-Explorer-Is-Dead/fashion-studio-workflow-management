import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { TableCard } from "@/components/shared/TableCard"
import { ORDER_STATUS_LABELS } from "@/lib/enums"
import { formatAmount, formatMoney, formatOrderRef, summariseOrder } from "@/lib/format"
import { orderDetail } from "@/services/mock/orders"

/*
 * Wireframe 6 — order details. Route: /orders/:orderId
 *
 * BACKEND: ordersApi.get(orderId)  ->  GET /api/orders/:id
 *   const orderId = Number(useParams().orderId)
 *   const { data: order } = useQuery({ queryKey: ["orders", orderId], queryFn: () => ordersApi.get(orderId) })
 *   Returns the order plus `dresses` and `payments` (OrderDetail).
 *
 * MONEY: the API sends no total, paid or outstanding figures. summariseOrder()
 * derives them exactly as view v_order_payment_summary does (cancelled dresses
 * excluded). Delivery charges also count toward the total in the database, but
 * GET /orders/:id does not include deliveries; pass their sum as the second
 * argument once a deliveries endpoint exists.
 *
 * STATUS ACTIONS: offer only nextOrderStatuses(order.orderStatus) from
 * lib/enums. Cancelling: see the note on OrderStatesPage.
 */
export default function OrderDetailsPage() {
  const order = orderDetail
  const summary = summariseOrder(order)

  return (
    <Screen
      section="Orders"
      title={`Order details · ${formatOrderRef(order.orderId)}`}
      subtitle={`${order.customerName} · ${ORDER_STATUS_LABELS[order.orderStatus]}`}
      actions={<ActionButton label="Record payment" to={`/orders/${order.orderId}/payment`} />}
    >
      <StatCards
        items={[
          { label: "Order total", value: formatMoney(summary.orderTotal) },
          { label: "Paid", value: formatMoney(summary.totalPaid) },
          { label: "Outstanding", value: formatMoney(summary.outstandingBalance) },
        ]}
      />
      <TableCard
        title="Dresses"
        rows={order.dresses}
        columns={[
          { key: "dressName", header: "Dress" },
          { key: "wearerName", header: "Wearer" },
          { key: "dressStatus", header: "Status", as: "status" },
          { key: "agreedPrice", header: "Price", format: formatAmount },
        ]}
        rowLink={(row) => `/production/dresses/${row.dressId}`}
      />
    </Screen>
  )
}
