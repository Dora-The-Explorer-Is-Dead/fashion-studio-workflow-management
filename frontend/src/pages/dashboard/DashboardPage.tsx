import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { TableCard } from "@/components/shared/TableCard"
import { formatDate, formatMoney, formatOrderRef } from "@/lib/format"
import { attentionOrders, dashboardStats } from "@/services/mock/dashboard"

/*
 * Wireframe 1 — dashboard.
 *
 * BACKEND:
 *   Stat cards: NO ENDPOINT YET. They map 1:1 to columns of view
 *     v_studio_dashboard (see mock/dashboard.ts); a GET /api/dashboard that
 *     returns that single row, camelCased, is all that is needed.
 *   Attention table: can use the EXISTING ordersApi.list() today, filtered to
 *     open statuses (draft, confirmed, in_production) and sorted by requiredDate.
 */
export default function DashboardPage() {
  const stats = dashboardStats

  return (
    <Screen
      section="Dashboard"
      title="Dashboard"
      subtitle="Studio operations at a glance"
      actions={<ActionButton label="View orders" to="/orders" />}
    >
      <StatCards
        items={[
          { label: "Active orders", value: String(stats.activeOrders) },
          { label: "In production", value: String(stats.dressesInProduction) },
          { label: "Receivables", value: formatMoney(stats.outstandingCustomerPayments) },
          { label: "Low stock", value: String(stats.lowStockMaterials) },
        ]}
      />
      <TableCard
        title="Orders requiring attention"
        rows={attentionOrders}
        columns={[
          { key: "orderId", header: "Order", format: formatOrderRef },
          { key: "customerName", header: "Customer" },
          { key: "requiredDate", header: "Due date", format: (value) => formatDate(value, { withYear: false }) },
          { key: "orderStatus", header: "Status", as: "status" },
        ]}
        rowLink={(row) => `/orders/${row.orderId}`}
      />
    </Screen>
  )
}
