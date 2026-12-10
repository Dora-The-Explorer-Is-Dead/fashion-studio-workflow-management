import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"

/*
 * Wireframe 10 — add / edit customer.
 * Routes: /customers/new (create) and /customers/:customerId/edit (edit).
 *
 * BACKEND:
 *   Create: customersApi.create(input)            ->  POST  /api/customers
 *   Edit:   customersApi.get(id) to prefill, then
 *           customersApi.update(id, changedFields) ->  PATCH /api/customers/:id
 *   Body (CustomerInput): { fullName, phone, email?, address? }
 *     fullName 2-100 chars, phone 1-20 chars, email a valid address or empty.
 *     To CLEAR email or address on edit, send "" (email) or null; the backend
 *     turns "" into null.
 *   PATCH needs at least one field, so send only what changed.
 *   Roles: admin, manager or sales.
 *   On 400, error.fieldErrors is keyed by these same names (fullName, phone...).
 */
export default function CustomerEditorPage() {
  return (
    <Screen
      section="Customers"
      title="Add / edit customer"
      subtitle="Contact details"
      actions={<ActionButton label="Save customer" to="/customers" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Full name", name: "fullName", placeholder: "Enter full name", required: true, maxLength: 100, hint: "2-100 characters" },
          { label: "Phone", name: "phone", type: "tel", placeholder: "03XXXXXXXXX", required: true, maxLength: 20 },
          { label: "Email (optional)", name: "email", type: "email", placeholder: "Email address", maxLength: 255 },
          { label: "Address (optional)", name: "address", type: "textarea", placeholder: "Street and city" },
        ]}
      />
    </Screen>
  )
}
