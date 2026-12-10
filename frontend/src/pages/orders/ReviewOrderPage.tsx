import { ActionButton, CommandButton } from "@/components/shared/ActionButton"
import { ConfirmButton } from "@/components/shared/ConfirmButton"
import { QueryView } from "@/components/shared/QueryView"
import { RuleNote } from "@/components/shared/RuleNote"
import { Screen } from "@/components/shared/Screen"
import { StatCards } from "@/components/shared/StatCards"
import { TableCard } from "@/components/shared/TableCard"
import { useAction, useLoad, useRouteId } from "@/lib/data"
import { SIZING_TYPE_LABELS } from "@/lib/enums"
import { formatAmount, formatMoney, formatOrderRef } from "@/lib/format"
import { dressesApi, ordersApi } from "@/services/resources"

/*
 * Wireframe 5 — step 3 of 3. Route: /orders/:orderId/review
 * Confirming calls sp_confirm_order, which checks every dress.
 */
export default function ReviewOrderPage() {
  const orderId = useRouteId("orderId")!
  const action = useAction()
  const page = useLoad(["orders", orderId], () => ordersApi.get(orderId))

  return (
    <QueryView query={page}>
      {(order) => (
        <Screen
          section="Orders"
          title="Review and confirm"
          subtitle={`${formatOrderRef(orderId)} · ${order.customerName} · Step 3 of 3`}
          actions={
            order.orderStatus === "draft" ? (
              <>
                <ActionButton label="Add dress" to={`/orders/${orderId}/dresses/new`} variant="outline" />
                <CommandButton
                  disabled={action.busy}
                  onClick={() => action.run(() => ordersApi.confirm(orderId), { to: `/orders/${orderId}` })}
                >
                  Confirm order
                </CommandButton>
              </>
            ) : (
              <ActionButton label="Open order" to={`/orders/${orderId}`} />
            )
          }
        >
          <TableCard
            title="Dress summary"
            rows={order.dresses}
            emptyMessage="No dresses yet. Add at least one before confirming."
            columns={[
              { key: "dressName", header: "Dress" },
              { key: "wearerName", header: "Wearer" },
              {
                key: "sizingType",
                header: "Sizing",
                format: (value, row) =>
                  row.sizeLabel ? `${SIZING_TYPE_LABELS[value]} · ${row.sizeLabel}` : SIZING_TYPE_LABELS[value],
              },
              {
                key: "hasGarmentMeasurement",
                header: "Measurements",
                format: (value, row) =>
                  value ? "Recorded" : row.sizingType === "standard" ? "Copied on confirmation" : "Missing",
              },
              { key: "agreedPrice", header: "Price (Rs.)", format: formatAmount },
            ]}
            rowActions={
              order.orderStatus === "draft"
                ? (row) => (
                    <ConfirmButton
                      size="row"
                      label="Remove"
                      title={`Remove ${row.dressName}?`}
                      description="The dress and its measurements are deleted from this draft."
                      onConfirm={() => action.run(() => dressesApi.remove(row.dressId), { success: "Dress removed" })}
                    />
                  )
                : undefined
            }
          />
          <StatCards items={[{ label: "Order total", value: formatMoney(order.orderTotal) }]} />
          <RuleNote text="Confirmation freezes sizing and measurements. After it, dresses cannot be added or removed." />
        </Screen>
      )}
    </QueryView>
  )
}
