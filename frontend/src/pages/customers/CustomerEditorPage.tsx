import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { customersApi } from "@/services/resources"

/* Wireframe 10 — /customers/new and /customers/:customerId/edit */
export default function CustomerEditorPage() {
  const customerId = useRouteId("customerId")
  const page = useLoad(["customers", customerId, "edit"], async () => (customerId ? customersApi.get(customerId) : null))

  return (
    <QueryView query={page}>
      {(customer) => (
        <FormScreen
          section="Customers"
          title={customer ? "Edit customer" : "Add customer"}
          subtitle="Contact details"
          submitLabel="Save customer"
          success="Customer saved"
          onSubmit={async (values) => {
            const input = {
              fullName: values.required("fullName"),
              phone: values.required("phone"),
              email: values.text("email"),
              address: values.text("address"),
            }
            const saved = customerId ? await customersApi.update(customerId, input) : await customersApi.create(input)
            return `/customers/${saved.customerId}`
          }}
        >
          <FormCard
            fields={[
              { label: "Full name", name: "fullName", value: customer?.fullName, required: true, minLength: 2, maxLength: 100 },
              { label: "Phone", name: "phone", type: "tel", value: customer?.phone, placeholder: "03XXXXXXXXX", required: true, maxLength: 20 },
              { label: "Email (optional)", name: "email", type: "email", value: customer?.email ?? "", maxLength: 255 },
              { label: "Address (optional)", name: "address", type: "textarea", value: customer?.address ?? "" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
