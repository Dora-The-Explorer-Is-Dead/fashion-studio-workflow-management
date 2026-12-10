import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { formatAmount, formatDate, formatMoney, formatOrderRef } from "@/lib/format"
import { ordersApi, reportsApi } from "@/services/resources"

/* Wireframe 1 — dashboard. Every figure is a column of view v_studio_dashboard. */
export default function DashboardPage() {
  const page = useLoad(["dashboard"], async () => {
    const [stats, orders] = await Promise.all([reportsApi.dashboard(), ordersApi.list()])
    return { stats, orders }
  })

  return (
    <QueryView query={page}>
      {({ stats, orders }) => (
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
              { label: "Low or out of stock", value: String(stats.lowStockMaterials + stats.outOfStockMaterials) },
              { label: "Delayed or rework", value: String(stats.delayedDresses) },
              { label: "Working now", value: String(stats.employeesCurrentlyWorking) },
              { label: "Ready to hand over", value: String(stats.readyForPickup + stats.readyForDispatch) },
              { label: "In transit", value: String(stats.deliveriesInTransit) },
            ]}
          />
          <TableCard
            title="Orders requiring attention"
            rows={orders
              .filter((order) => ["draft", "confirmed", "in_production"].includes(order.orderStatus))
              .sort((a, b) => (a.requiredDate ?? "9999").localeCompare(b.requiredDate ?? "9999"))}
            columns={[
              { key: "orderId", header: "Order", format: formatOrderRef },
              { key: "customerName", header: "Customer" },
              { key: "requiredDate", header: "Due date", format: (value) => formatDate(value) },
              { key: "outstandingBalance", header: "Outstanding (Rs.)", format: formatAmount },
              { key: "orderStatus", header: "Status", as: "status" },
            ]}
            rowLink={(row) => `/orders/${row.orderId}`}
          />
        </Screen>
      )}
    </QueryView>
  )
}
