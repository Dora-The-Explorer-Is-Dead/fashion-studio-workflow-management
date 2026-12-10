import { useSearchParams } from "react-router-dom"

import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad } from "@/lib/data"
import { customersApi, ordersApi } from "@/services/resources"

/* Wireframe 3 — step 1 of 3. Saves a draft order, then dresses attach to its id. */
export default function CreateOrderPage() {
  const [params] = useSearchParams()
  const page = useLoad(["customers"], customersApi.list)

  return (
    <QueryView query={page}>
      {(customers) => (
        <FormScreen
          section="Orders"
          title="Create order"
          subtitle="Step 1 of 3 · Customer and order details"
          actions={<ActionButton label="New customer" to="/customers/new" variant="outline" />}
          submitLabel="Continue to dresses"
          success="Draft order created"
          onSubmit={async (values) => {
            const order = await ordersApi.create({
              customerId: Number(values.required("customerId")),
              requiredDate: values.text("requiredDate"),
              notes: values.text("notes"),
            })
            return `/orders/${order.orderId}/dresses/new`
          }}
        >
          <FormCard
            fields={[
              {
                label: "Customer",
                name: "customerId",
                type: "select",
                required: true,
                value: params.get("customerId") ?? "",
                options: [
                  { value: "", label: "Choose a customer" },
                  ...customers.map((customer) => ({
                    value: String(customer.customerId),
                    label: `${customer.fullName} · ${customer.phone}`,
                  })),
                ],
              },
              { label: "Required date", name: "requiredDate", type: "date", hint: "Optional" },
              { label: "Notes", name: "notes", type: "textarea" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
