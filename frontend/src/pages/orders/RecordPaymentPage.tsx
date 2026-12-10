import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"
import { PAYMENT_METHOD_LABELS, toOptions } from "@/lib/enums"
import { formatMoney, formatOrderRef, summariseOrder } from "@/lib/format"
import { orderDetail } from "@/services/mock/orders"

/*
 * Wireframe 7 — record payment. Route: /orders/:orderId/payment
 *
 * BACKEND: paymentsApi.create(input)  ->  POST /api/payments
 *   Body (PaymentInput):
 *     orderId               number   from the URL, not the form
 *     amount                number   > 0
 *     paymentMethod         "cash" | "bank_transfer" | "card" | "other"
 *     transactionReference  string | null   max 150 chars
 *     notes                 string | null
 *   Do NOT send a date: payment_date is stamped by the server.
 *   Roles: admin, manager, sales or accounts.
 *   After saving, invalidate ["orders", orderId] so the totals refresh.
 *
 * The outstanding figure comes from ordersApi.get(orderId) + summariseOrder().
 * The database allows overpayment (it reports payment status "overpaid"), so
 * blocking amounts above the balance is a UI decision, not a backend rule.
 *
 * Fixed here: the method list lacked "Other", and its options were labels
 * ("Bank transfer") instead of the API's values ("bank_transfer").
 */
export default function RecordPaymentPage() {
  const order = orderDetail
  const { outstandingBalance } = summariseOrder(order)

  return (
    <Screen
      section="Orders"
      title="Record payment"
      subtitle={`${formatOrderRef(order.orderId)} · Outstanding ${formatMoney(outstandingBalance)}`}
      actions={<ActionButton label="Save payment" to={`/orders/${order.orderId}`} demoSave />}
    >
      <FormCard
        fields={[
          { label: "Amount (Rs.)", name: "amount", type: "number", value: "25000", required: true, min: 0.01, step: 0.01 },
          {
            label: "Payment method",
            name: "paymentMethod",
            type: "select",
            value: "bank_transfer",
            required: true,
            options: toOptions(PAYMENT_METHOD_LABELS),
          },
          { label: "Transaction reference", name: "transactionReference", value: "TX-002", maxLength: 150 },
          { label: "Notes", name: "notes", type: "textarea", value: "Second installment" },
        ]}
      />
    </Screen>
  )
}
