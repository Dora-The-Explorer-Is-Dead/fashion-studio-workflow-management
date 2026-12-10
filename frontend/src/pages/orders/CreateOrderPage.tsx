import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { customers } from "@/services/mock/customers"

/*
 * Wireframe 3 — create order, step 1 of 3.
 *
 * BACKEND: ordersApi.create(input)  ->  POST /api/orders
 *   Body (OrderInput): { customerId: number, requiredDate?: "YYYY-MM-DD" | null, notes?: string | null }
 *   Returns the new order with orderStatus "draft" (a trigger forces new orders to draft).
 *
 * FLOW: the order must exist BEFORE dresses can be added, because POST /dresses
 * needs its orderId. So "Continue to dresses" should:
 *   1. POST /orders with this form
 *   2. navigate(`/orders/${order.orderId}/dresses/new`)
 * The demo link goes to draft order 2.
 *
 * Customer options: customersApi.list() -> option value = String(customerId).
 * Send customerId back as a NUMBER: Number(formData.get("customerId")).
 * Roles: creating orders needs admin, manager or sales.
 */
export default function CreateOrderPage() {
  return (
    <Screen
      section="Orders"
      title="Create order"
      subtitle="Step 1 of 3 · Customer and order details"
      actions={
        <>
          <ActionButton label="New customer" to="/customers/new" variant="outline" />
          <ActionButton label="Continue to dresses" to="/orders/2/dresses/new" demoSave />
        </>
      }
    >
      <FormCard
        fields={[
          {
            label: "Customer",
            name: "customerId",
            type: "select",
            required: true,
            options: customers.map((customer) => ({ value: String(customer.customerId), label: customer.fullName })),
          },
          { label: "Required date", name: "requiredDate", type: "date", value: "2026-12-25", hint: "Optional" },
          { label: "Notes", name: "notes", type: "textarea", value: "Special occasion" },
        ]}
      />
    </Screen>
  )
}
