import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { useLoad, useRouteId } from "@/lib/data"
import { PAYMENT_METHOD_LABELS, toOptions } from "@/lib/enums"
import { formatMoney, formatOrderRef } from "@/lib/format"
import { ordersApi, paymentsApi } from "@/services/resources"
import type { PaymentMethod } from "@/services/types"

/* Wireframe 7 — record payment. Route: /orders/:orderId/payment */
export default function RecordPaymentPage() {
  const orderId = useRouteId("orderId")!
  const page = useLoad(["orders", orderId], () => ordersApi.get(orderId))

  return (
    <QueryView query={page}>
      {(order) => (
        <FormScreen
          section="Orders"
          title="Record payment"
          subtitle={`${formatOrderRef(orderId)} · ${order.customerName} · Outstanding ${formatMoney(order.outstandingBalance)}`}
          submitLabel="Save payment"
          success="Payment recorded"
          onSubmit={async (values) => {
            await paymentsApi.create({
              orderId,
              amount: Number(values.required("amount")),
              paymentMethod: values.required<PaymentMethod>("paymentMethod"),
              transactionReference: values.text("transactionReference"),
              notes: values.text("notes"),
            })
            return `/orders/${orderId}`
          }}
        >
          <FormCard
            fields={[
              { label: "Amount (Rs.)", name: "amount", type: "number", required: true, min: 0.01, step: 0.01 },
              { label: "Payment method", name: "paymentMethod", type: "select", options: toOptions(PAYMENT_METHOD_LABELS) },
              { label: "Transaction reference", name: "transactionReference", maxLength: 150 },
              { label: "Notes", name: "notes", type: "textarea" },
            ]}
          />
        </FormScreen>
      )}
    </QueryView>
  )
}
