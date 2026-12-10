import { useState } from "react"
import { useSearchParams } from "react-router-dom"

import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useLoad } from "@/lib/data"
import { DELIVERY_METHOD_LABELS, toOptions } from "@/lib/enums"
import { formatDate, formatMoney, formatOrderRef } from "@/lib/format"
import { customersApi, deliveriesApi, ordersApi } from "@/services/resources"
import type { DeliveryMethod } from "@/services/types"

/*
 * Wireframe 41 — create delivery. /deliveries/new asks for the order first;
 * /deliveries/new?orderId=1 goes straight to its dresses.
 * A dress can be in one active delivery only (trg_validate_delivery_item).
 */
export default function CreateDeliveryPage() {
  const [params] = useSearchParams()
  const orderId = Number(params.get("orderId"))
  return orderId ? <DeliveryForm orderId={orderId} /> : <ChooseOrder />
}

function ChooseOrder() {
  const page = useLoad(["orders"], () => ordersApi.list())

  return (
    <QueryView query={page}>
      {(orders) => (
        <Screen section="Deliveries" title="Create delivery" subtitle="Choose the order to deliver">
          <TableCard
            title="Orders"
            rows={orders.filter((order) => ["confirmed", "in_production", "completed"].includes(order.orderStatus))}
            columns={[
              { key: "orderId", header: "Order", format: formatOrderRef },
              { key: "customerName", header: "Customer" },
              { key: "requiredDate", header: "Required date", format: (value) => formatDate(value) },
              { key: "orderStatus", header: "Status", as: "status" },
            ]}
            rowLink={(row) => `/deliveries/new?orderId=${row.orderId}`}
            searchable
          />
        </Screen>
      )}
    </QueryView>
  )
}

function DeliveryForm({ orderId }: { orderId: number }) {
  const [method, setMethod] = useState<DeliveryMethod>("domestic")
  const page = useLoad(["orders", orderId, "delivery"], async () => {
    const order = await ordersApi.get(orderId)
    return { order, customer: await customersApi.get(order.customerId) }
  })

  return (
    <QueryView query={page}>
      {({ order, customer }) => (
        <FormScreen
          section="Deliveries"
          title="Create delivery"
          subtitle={`${formatOrderRef(orderId)} · ${order.customerName} · Outstanding ${formatMoney(order.outstandingBalance)}`}
          submitLabel="Save delivery"
          success="Delivery scheduled"
          onSubmit={async (values) => {
            const delivery = await deliveriesApi.create({
              orderId,
              deliveryMethod: method,
              recipientName: values.required("recipientName"),
              recipientPhone: values.text("recipientPhone"),
              deliveryAddress: values.text("deliveryAddress"),
              deliveryCharge: values.number("deliveryCharge") ?? 0,
              scheduledDate: values.text("scheduledDate"),
              dressIds: values.ids("dressIds"),
              notes: values.text("notes"),
            })
            return `/deliveries/${delivery.deliveryId}`
          }}
        >
          <FormCard
            fields={[
              {
                label: "Method",
                name: "deliveryMethod",
                type: "select",
                value: method,
                onChange: (value) => setMethod(value as DeliveryMethod),
                options: toOptions(DELIVERY_METHOD_LABELS),
              },
              { label: "Recipient name", name: "recipientName", value: customer.fullName, required: true, maxLength: 100 },
              { label: "Recipient phone", name: "recipientPhone", type: "tel", value: customer.phone, maxLength: 20 },
              { label: "Customer charge (Rs.)", name: "deliveryCharge", type: "number", value: "0", min: 0, step: 0.01, hint: "Added to the order total" },
              { label: "Scheduled date", name: "scheduledDate", type: "date" },
              ...(method === "pickup"
                ? []
                : [{ label: "Address", name: "deliveryAddress", type: "textarea" as const, value: customer.address ?? "", required: true }]),
              { label: "Notes", name: "notes", type: "textarea" },
            ]}
          />
          <TableCard
            title="Select dresses"
            rows={order.dresses.filter((dress) => dress.dressStatus !== "cancelled")}
            columns={[
              {
                key: "dressId",
                header: "Include",
                format: (value, row) => (
                  <input
                    type="checkbox"
                    name="dressIds"
                    value={value}
                    defaultChecked={row.dressStatus === "completed"}
                    aria-label={row.dressName}
                    className="size-4 accent-primary"
                  />
                ),
              },
              { key: "dressName", header: "Dress" },
              { key: "wearerName", header: "Wearer" },
              { key: "dressStatus", header: "Status", as: "status" },
            ]}
          />
          <RuleNote text="Unfinished dresses can be scheduled, but the delivery cannot be marked ready until every dress in it is completed." />
        </FormScreen>
      )}
    </QueryView>
  )
}
