import { ActionButton } from "@/components/shared/ActionButton"
import { DetailList } from "@/components/shared/DetailList"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { formatDate, formatOrderRef } from "@/lib/format"
import { customers, orderHistory } from "@/services/mock/customers"

/*
 * Wireframe 9 — customer profile. Route: /customers/:customerId
 *
 * BACKEND:
 *   customersApi.get(customerId)       ->  GET /api/customers/:id   (data.customer)
 *   ordersApi.list({ customerId })     ->  GET /api/orders?customerId=:id
 *   const customerId = Number(useParams().customerId)
 *
 * email and address are nullable: render "—" for null.
 */
export default function CustomerProfilePage() {
  const customer = customers[0]

  return (
    <Screen
      section="Customers"
      title="Customer profile"
      subtitle={`${customer.fullName} · Contact and order history`}
      actions={<ActionButton label="Edit customer" to={`/customers/${customer.customerId}/edit`} />}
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
        rows={orderHistory}
        columns={[
          { key: "orderId", header: "Order", format: formatOrderRef },
          { key: "orderDate", header: "Date", format: (value) => formatDate(value) },
          { key: "orderStatus", header: "Status", as: "status" },
        ]}
        rowLink={(row) => `/orders/${row.orderId}`}
      />
    </Screen>
  )
}
