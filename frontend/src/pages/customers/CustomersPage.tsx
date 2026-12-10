import { ActionButton } from "@/components/shared/ActionButton"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { customersApi } from "@/services/resources"

/* Wireframe 8 — customer register. */
export default function CustomersPage() {
  const page = useLoad(["customers"], customersApi.list)

  return (
    <QueryView query={page}>
      {(customers) => (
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
              { key: "email", header: "Email" },
              { key: "orderCount", header: "Orders" },
            ]}
            rowLink={(row) => `/customers/${row.customerId}`}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}
