import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { formatAmount, formatDate, formatOrderRef } from "@/lib/format"
import { useCan } from "@/lib/session"
import { ordersApi } from "@/services/resources"

/* Wireframe 2 — order register. Totals come from view v_order_payment_summary. */
export default function OrdersPage() {
  const can = useCan()
  const page = useLoad(["orders"], () => ordersApi.list())

  return (
    <QueryView query={page}>
      {(orders) => (
        <Screen
          section="Orders"
          title="Orders"
          subtitle="Search and manage customer orders"
          actions={can("sales") && <ActionButton label="New order" to="/orders/new" />}
        >
          <TableCard
            title="Order register"
            rows={orders}
            columns={[
              { key: "orderId", header: "Order", format: formatOrderRef },
              { key: "customerName", header: "Customer" },
              { key: "requiredDate", header: "Required date", format: (value) => formatDate(value) },
              { key: "orderTotal", header: "Total (Rs.)", format: formatAmount },
              { key: "paymentStatus", header: "Payment", as: "status" },
              { key: "orderStatus", header: "Status", as: "status" },
            ]}
            rowLink={(row) => `/orders/${row.orderId}`}
            filters={["paymentStatus", "orderStatus"]}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
