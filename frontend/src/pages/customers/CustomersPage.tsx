import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { customers } from "@/services/mock/customers"

/*
 * Wireframe 8 — customer register.
 *
 * BACKEND: customersApi.list({ q })  ->  GET /api/customers?q=&limit=&offset=
 *   Response is WRAPPED (data.customers); customersApi already unwraps it.
 *   `q` searches name, phone and email on the server, so once live, feed the
 *   search box into the query key instead of filtering in the browser.
 *
 * GAP: "Orders" uses orderCount, an extra mock field. GET /customers returns
 * no order count; the backend needs a COUNT join, or drop the column.
 */
export default function CustomersPage() {
  return (
    <Screen
      section="Customers"
      title="Customers"
      subtitle="Customer directory"
      actions={<ActionButton label="Add customer" to="/customers/new" />}
    >
      <TableCard
        title="Customer register"
        rows={customers}
        columns={[
          { key: "fullName", header: "Name" },
          { key: "phone", header: "Phone" },
          { key: "email", header: "Email", format: (value) => value ?? "—" },
          { key: "orderCount", header: "Orders" },
        ]}
        rowLink={(row) => `/customers/${row.customerId}`}
        searchable
      />
    </Screen>
  )
}
