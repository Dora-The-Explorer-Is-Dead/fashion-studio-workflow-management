import { ActionButton } from "@/components/shared/ActionButton"
import { FormCard } from "@/components/shared/FormCard"
import { Screen } from "@/components/shared/Screen"

/*
 * Wireframe 43 — dispatch shipment. Route: /deliveries/:deliveryId/dispatch
 *
 * BACKEND: NO ENDPOINT YET. Updates the delivery: courierName, trackingNumber,
 * courierCost >= 0, deliveryAddress, deliveryStatus -> "dispatched" with
 * dispatchedAt set (server time). Not allowed for pickup deliveries.
 */
export default function DispatchPage() {
  return (
    <Screen
      section="Deliveries"
      title="Dispatch shipment"
      subtitle="DEL-001 · Domestic"
      actions={<ActionButton label="Confirm dispatch" to="/deliveries/1" demoSave />}
    >
      <FormCard
        fields={[
          { label: "Courier", name: "courierName", value: "TCS", required: true, maxLength: 100 },
          { label: "Tracking number", name: "trackingNumber", value: "TEST-TCS-001", maxLength: 150 },
          { label: "Courier cost", name: "courierCost", type: "number", value: "350", min: 0, step: 0.01 },
          { label: "Delivery address", name: "deliveryAddress", value: "Karachi", required: true },
        ]}
      />
    </Screen>
  )
}
