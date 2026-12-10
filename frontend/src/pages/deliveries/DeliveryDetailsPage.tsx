import { ActionButton, CommandButton } from "@/components/shared/ActionButton"
import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { DetailList } from "@/components/shared/DetailList"
import { QueryView } from "@/components/shared/QueryView"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { DELIVERY_METHOD_LABELS, humanize } from "@/lib/enums"
import { formatDate, formatDateTime, formatDeliveryRef, formatMoney, formatOrderRef } from "@/lib/format"
import { deliveriesApi } from "@/services/resources"
import type { DeliveryStatus } from "@/services/types"

/*
 * Wireframe 42 — delivery details. Route: /deliveries/:deliveryId
 * Courier: pending, ready, dispatched, then delivered or failed. Pickup skips
 * dispatch. trg_validate_delivery enforces this and stamps the times.
 */
export default function DeliveryDetailsPage() {
  const deliveryId = useRouteId("deliveryId")!
  const action = useAction()
  const page = useLoad(["deliveries", deliveryId], () => deliveriesApi.get(deliveryId))
  const move = (status: Exclude<DeliveryStatus, "pending">, success: string, notes?: string) =>
    action.run(() => deliveriesApi.setStatus(deliveryId, { status, notes }), { success })

  return (
    <QueryView query={page}>
      {(delivery) => {
        const status = delivery.deliveryStatus
        const pickup = delivery.deliveryMethod === "pickup"

        return (
          <Screen
            section="Deliveries"
            title="Delivery details"
            subtitle={`${formatDeliveryRef(deliveryId)} · ${formatOrderRef(delivery.orderId)} · ${humanize(delivery.deliveryHealth)}`}
            actions={
              <>
                {(status === "pending" || status === "ready") && (
                  <ConfirmButton
                    label="Cancel delivery"
                    title="Cancel this delivery?"
                    description="Its charge leaves the order total and its dresses can be scheduled again."
                    disabled={action.busy}
                    onConfirm={() => move("cancelled", "Delivery cancelled")}
                  />
                )}
                {status === "pending" && (
                  <CommandButton disabled={action.busy} onClick={() => move("ready", "Delivery is ready")}>
                    Mark ready
                  </CommandButton>
                )}
                {status === "ready" && !pickup && <ActionButton label="Dispatch" to={`/deliveries/${deliveryId}/dispatch`} />}
                {status === "dispatched" && (
                  <ConfirmButton
                    label="Mark failed"
                    title="Did the delivery fail?"
                    description="This record is closed. Create a new delivery to try again."
                    reason="What happened?"
                    disabled={action.busy}
                    onConfirm={(reason) => move("failed", "Delivery marked as failed", reason)}
                  />
                )}
                {((status === "ready" && pickup) || status === "dispatched") && (
                  <CommandButton
                    disabled={action.busy}
                    onClick={() => move("delivered", pickup ? "Order collected" : "Order delivered")}
                  >
                    {pickup ? "Mark collected" : "Mark delivered"}
                  </CommandButton>
                )}
              </>
            }
          >
            <DetailList
              items={[
                { label: "Recipient", value: delivery.recipientName },
                { label: "Phone", value: delivery.recipientPhone ?? "—" },
                { label: "Method", value: DELIVERY_METHOD_LABELS[delivery.deliveryMethod] },
                { label: "Scheduled", value: formatDate(delivery.scheduledDate) },
                { label: "Customer charge", value: formatMoney(delivery.deliveryCharge) },
                ...(pickup
                  ? []
                  : [
                      { label: "Address", value: delivery.deliveryAddress ?? "—" },
                      { label: "Courier", value: delivery.courierName ?? "—" },
                      { label: "Tracking number", value: delivery.trackingNumber ?? "—" },
                      { label: "Courier cost", value: delivery.courierCost === null ? "—" : formatMoney(delivery.courierCost) },
                      { label: "Dispatched", value: formatDateTime(delivery.dispatchedAt) },
                    ]),
                { label: pickup ? "Collected" : "Delivered", value: formatDateTime(delivery.deliveredAt) },
                { label: "Notes", value: delivery.notes ?? "—" },
              ]}
            />
            <TableCard
              title="Included dresses"
              rows={delivery.items}
              columns={[
                { key: "dressName", header: "Dress" },
                { key: "dressStatus", header: "Production status", as: "status" },
              ]}
              rowActions={
                status === "pending"
                  ? (item) => (
                      <ConfirmButton
                        size="row"
                        label="Remove"
                        title={`Remove ${item.dressName}?`}
                        description="The dress can then be added to another delivery."
                        onConfirm={() =>
                          action.run(() => deliveriesApi.removeItem(deliveryId, item.dressId), { success: "Dress removed" })
                        }
                      />
                    )
                  : undefined
              }
            />
          </Screen>
        )
      }}
    </QueryView>
  )
}
