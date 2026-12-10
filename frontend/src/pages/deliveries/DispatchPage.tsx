import { FormCard } from "@/components/shared/FormCard"
import { FormScreen } from "@/components/shared/FormScreen"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { useLoad, useRouteId } from "@/lib/data"
import { DELIVERY_METHOD_LABELS } from "@/lib/enums"
import { formatDeliveryRef } from "@/lib/format"
import { deliveriesApi } from "@/services/resources"

/* Wireframe 43 — dispatch shipment. Route: /deliveries/:deliveryId/dispatch */
export default function DispatchPage() {
  const deliveryId = useRouteId("deliveryId")!
  const page = useLoad(["deliveries", deliveryId], () => deliveriesApi.get(deliveryId))

  return (
    <QueryView query={page}>
      {(delivery) => (
        <FormScreen
          section="Deliveries"
          title="Dispatch shipment"
          subtitle={`${formatDeliveryRef(deliveryId)} · ${DELIVERY_METHOD_LABELS[delivery.deliveryMethod]} · ${delivery.recipientName}`}
          submitLabel="Confirm dispatch"
          success="Shipment dispatched"
          onSubmit={async (values) => {
            await deliveriesApi.setStatus(deliveryId, {
              status: "dispatched",
              courierName: values.required("courierName"),
              trackingNumber: values.required("trackingNumber"),
              courierCost: values.number("courierCost"),
              deliveryAddress: values.required("deliveryAddress"),
            })
            return `/deliveries/${deliveryId}`
          }}
        >
          <FormCard
            fields={[
              { label: "Courier", name: "courierName", value: delivery.courierName ?? "", required: true, maxLength: 100, suggestions: ["TCS", "Skynet", "DHL"] },
              { label: "Tracking number", name: "trackingNumber", value: delivery.trackingNumber ?? "", required: true, maxLength: 150 },
              { label: "Courier cost (Rs.)", name: "courierCost", type: "number", value: String(delivery.courierCost ?? ""), min: 0, step: 0.01 },
              { label: "Delivery address", name: "deliveryAddress", type: "textarea", value: delivery.deliveryAddress ?? "", required: true },
            ]}
          />
          <RuleNote text="Courier, tracking number and address are locked after dispatch." />
        </FormScreen>
      )}
    </QueryView>
  )
}
