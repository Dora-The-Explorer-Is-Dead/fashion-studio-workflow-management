import { ActionButton } from "@/components/shared/ActionButton"
import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { DetailList } from "@/components/shared/DetailList"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { TableCard } from "@/components/shared/TableCard"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS } from "@/lib/enums"
import { formatAmount, formatDate, formatDateTime, formatMoney, formatOrderRef } from "@/lib/format"
import { useCan } from "@/lib/session"
import { ordersApi } from "@/services/resources"

/*
 * Wireframe 6 — order details. Route: /orders/:orderId
 * Money comes from v_order_payment_summary. The status moves to in production
 * and completed by itself, as the production procedures run.
 */
export default function OrderDetailsPage() {
  const orderId = useRouteId("orderId")!
  const can = useCan()
  const action = useAction()
  const page = useLoad(["orders", orderId], () => ordersApi.get(orderId))

  return (
    <QueryView query={page}>
      {(order) => (
        <Screen
          section="Orders"
          title={`Order details · ${formatOrderRef(orderId)}`}
          subtitle={`${order.customerName} · ${ORDER_STATUS_LABELS[order.orderStatus]}`}
          actions={
            <>
              {can("sales") && ["draft", "confirmed"].includes(order.orderStatus) && (
                <ConfirmButton
                  label="Cancel order"
                  title={`Cancel ${formatOrderRef(orderId)}?`}
                  description="Its dresses, scheduled stages, assignments and deliveries are cancelled too."
                  reason="Reason for cancelling"
                  disabled={action.busy}
                  onConfirm={(reason) => action.run(() => ordersApi.cancel(orderId, reason))}
                />
              )}
              {can("sales") && ["in_production", "completed"].includes(order.orderStatus) && (
                <ActionButton label="Create delivery" to={`/deliveries/new?orderId=${orderId}`} variant="outline" />
              )}
              {can("payments") && order.orderStatus !== "cancelled" && (
                <ActionButton
                  label="Record payment"
                  to={`/orders/${orderId}/payment`}
                  variant={order.orderStatus === "draft" ? "outline" : "default"}
                />
              )}
              {can("sales") && order.orderStatus === "draft" && (
                <ActionButton label="Review and confirm" to={`/orders/${orderId}/review`} />
              )}
            </>
          }
        >
          <StatCards
            items={[
              { label: "Order total", value: formatMoney(order.orderTotal) },
              { label: "Paid", value: formatMoney(order.totalPaid) },
              { label: "Outstanding", value: formatMoney(order.outstandingBalance) },
            ]}
          />
          <DetailList
            items={[
              { label: "Ordered", value: formatDate(order.orderDate) },
              { label: "Required by", value: formatDate(order.requiredDate) },
              { label: "Payment status", value: PAYMENT_STATUS_LABELS[order.paymentStatus] },
              { label: "Delivery charges", value: formatMoney(order.deliveryTotal) },
              { label: "Notes", value: order.notes ?? "—" },
            ]}
          />
          <TableCard
            title="Dresses"
            rows={order.dresses}
            columns={[
              { key: "dressName", header: "Dress" },
              { key: "wearerName", header: "Wearer" },
              { key: "dressStatus", header: "Status", as: "status" },
              { key: "agreedPrice", header: "Price (Rs.)", format: formatAmount },
            ]}
            rowLink={can("production") ? (row) => `/production/dresses/${row.dressId}` : undefined}
          />
          <TableCard
            title="Payments"
            rows={order.payments}
            emptyMessage="No payments recorded"
            columns={[
              { key: "paymentDate", header: "Date", format: formatDateTime },
              { key: "amount", header: "Amount (Rs.)", format: formatAmount },
              { key: "paymentMethod", header: "Method", format: (value) => PAYMENT_METHOD_LABELS[value] },
              { key: "transactionReference", header: "Reference" },
              { key: "notes", header: "Notes" },
            ]}
          />
        </Screen>
      )}
    </QueryView>
  )
}
