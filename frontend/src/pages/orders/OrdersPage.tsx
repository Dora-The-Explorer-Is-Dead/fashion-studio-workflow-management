import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatAmount, formatDate, formatOrderRef } from "@/lib/format"
import { orders } from "@/services/mock/orders"

/*
 * Wireframe 2 — order register.
 *
 * BACKEND: ordersApi.list()  ->  GET /api/orders?status=&customerId=&limit=&offset=
 *   Replace `orders` with:
 *     const { data: orders = [] } = useQuery({ queryKey: ["orders"], queryFn: () => ordersApi.list() })
 *
 * GAPS:
 *   - The API returns no order total. The "Total" column uses orderTotal, an
 *     extra mock field (see mock/orders.ts). Needs the list endpoint to join
 *     view v_order_payment_summary, or drop the column.
 *   - There is no text search on GET /orders (only status and customerId
 *     filters), so the search box filters the loaded page in the browser.
 *     Default page size is 20; pass { limit: 100 } for more.
 */
export default function OrdersPage() {
  return (
    <Screen
      section="Orders"
      title="Orders"
      subtitle="Search and manage customer orders"
      actions={<ActionButton label="New order" to="/orders/new" />}
    >
      <TableCard
        title="Order register"
        rows={orders}
        columns={[
          { key: "orderId", header: "Order", format: formatOrderRef },
          { key: "customerName", header: "Customer" },
          { key: "requiredDate", header: "Required date", format: (value) => formatDate(value) },
          { key: "orderTotal", header: "Total (Rs.)", format: formatAmount },
          { key: "orderStatus", header: "Status", as: "status" },
        ]}
        rowLink={(row) => `/orders/${row.orderId}`}
        searchable
      />
    </Screen>
  )
}
