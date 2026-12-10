import { ActionButton } from "@/components/shared/ActionButton"
import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { DetailList } from "@/components/shared/DetailList"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { formatAmount, formatDate, formatOrderRef } from "@/lib/format"
import { useCan } from "@/lib/session"
import { customersApi, ordersApi } from "@/services/resources"

/*
 * Wireframe 9 — customer profile. Route: /customers/:customerId
 * Deleting is refused by the foreign key once the customer has orders.
 */
export default function CustomerProfilePage() {
  const customerId = useRouteId("customerId")!
  const can = useCan()
  const action = useAction()
  const page = useLoad(["customers", customerId], async () => {
    const [customer, orders] = await Promise.all([customersApi.get(customerId), ordersApi.list({ customerId })])
    return { customer, orders }
  })

  return (
    <QueryView query={page}>
      {({ customer, orders }) => (
        <Screen
          section="Customers"
          title="Customer profile"
          subtitle={`${customer.fullName} · Contact and order history`}
          actions={
            can("sales") && (
              <>
                <ConfirmButton
                  label="Delete"
                  title={`Delete ${customer.fullName}?`}
                  description="Only customers without orders can be deleted."
                  disabled={action.busy}
                  onConfirm={() =>
                    action.run(() => customersApi.remove(customerId), { success: "Customer deleted", to: "/customers" })
                  }
                />
                <ActionButton label="Edit customer" to={`/customers/${customerId}/edit`} variant="outline" />
                <ActionButton label="New order" to={`/orders/new?customerId=${customerId}`} />
              </>
            )
          }
        >
          <DetailList
            items={[
              { label: "Full name", value: customer.fullName },
              { label: "Phone", value: customer.phone },
              { label: "Email", value: customer.email ?? "—" },
              { label: "Address", value: customer.address ?? "—" },
            ]}
          />
          <TableCard
            title="Order history"
            rows={orders}
            emptyMessage="No orders yet"
            columns={[
              { key: "orderId", header: "Order", format: formatOrderRef },
              { key: "orderDate", header: "Date", format: (value) => formatDate(value) },
              { key: "orderTotal", header: "Total (Rs.)", format: formatAmount },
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
