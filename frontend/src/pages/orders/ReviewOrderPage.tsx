import { useParams } from "react-router-dom"

import { ActionButton } from "@/components/shared/ActionButton"
import { Screen } from "@/components/shared/Screen"
import { TableCard } from "@/components/shared/TableCard"
import { SIZING_TYPE_LABELS } from "@/lib/enums"
import { formatAmount, formatOrderRef, summariseOrder } from "@/lib/format"
import { draftDresses } from "@/services/mock/orders"

/*
 * Wireframe 5 — review and confirm, step 3 of 3. Route: /orders/:orderId/review
 *
 * BACKEND:
 *   Load:    ordersApi.get(orderId)  ->  GET /api/orders/:id   (use .dresses)
 *   Confirm: ordersApi.setStatus(orderId, { orderStatus: "confirmed" })
 *            ->  PATCH /api/orders/:id/status
 *
 * BEFORE ENABLING "Confirm order", check in the UI — the database rejects
 * these and the API currently reports any rejection as a bare 500:
 *   - order is "draft" (canTransition("draft", "confirmed") in lib/enums)
 *   - at least one non-cancelled dress
 *   - every non-cancelled dress has a garment measurement. GET /orders/:id
 *     does NOT say which dresses have one; call dressesApi.get(dressId) and
 *     check garmentMeasurement !== null, or ask the backend to add a flag.
 *
 * The total uses summariseOrder(), which matches the database's own formula
 * (cancelled dresses excluded). The API does not return a total.
 */
export default function ReviewOrderPage() {
  const { orderId = "2" } = useParams()
  const summary = summariseOrder({ dresses: draftDresses, payments: [] })

  return (
    <Screen
      section="Orders"
      title="Review and confirm"
      subtitle={`${formatOrderRef(Number(orderId))} · Step 3 of 3 · Review dresses and payments`}
      actions={
        <>
          <ActionButton label="Check for issues" to="/orders/states" variant="outline" />
          <ActionButton label="Confirm order" to={`/orders/${orderId}`} demoSave />
        </>
      }
    >
      <TableCard
        title="Dress summary"
        rows={draftDresses}
        columns={[
          { key: "dressName", header: "Dress" },
          { key: "wearerName", header: "Wearer" },
          { key: "sizingType", header: "Sizing", format: (value) => SIZING_TYPE_LABELS[value] },
          { key: "agreedPrice", header: "Price", format: formatAmount },
        ]}
        footer={{ label: "Total", value: formatAmount(summary.orderTotal) }}
      />
    </Screen>
  )
}
