/**
 * NO ENDPOINT YET. Tables delivery and delivery_item; view v_delivery_summary.
 * Deliveries are identified by integer deliveryId; "DEL-001" is display only
 * (formatDeliveryRef in lib/format).
 *
 * Rules from schema.sql worth enforcing in the form before submitting:
 *   - deliveryAddress is required unless deliveryMethod is "pickup"
 *   - pickup cannot have courierName, trackingNumber or a dispatch
 *   - status "delivered" <=> deliveredAt is set
 */
import type { Delivery, DressStatus } from "@/services/types"

export const deliveries: Delivery[] = [
  {
    deliveryId: 1,
    orderId: 1,
    deliveryMethod: "domestic",
    recipientName: "Ayesha Ahmed",
    recipientPhone: "03000000001",
    deliveryAddress: "Karachi",
    courierName: null,
    trackingNumber: null,
    deliveryCharge: 0,
    courierCost: null,
    scheduledDate: "2026-12-07",
    dispatchedAt: null,
    deliveredAt: null,
    deliveryStatus: "ready",
    notes: null,
  },
  {
    deliveryId: 2,
    orderId: 1,
    deliveryMethod: "pickup",
    recipientName: "Ayesha Ahmed",
    recipientPhone: "03000000001",
    deliveryAddress: null,
    courierName: null,
    trackingNumber: null,
    deliveryCharge: 0,
    courierCost: null,
    scheduledDate: "2026-12-10",
    dispatchedAt: null,
    deliveredAt: null,
    deliveryStatus: "pending",
    notes: null,
  },
]

/** A dress of the order, for choosing what goes into a delivery (delivery_item). */
export type DeliverableDress = { dressId: number; dressName: string; dressStatus: DressStatus; include: boolean }

export const selectableDresses: DeliverableDress[] = [
  { dressId: 1, dressName: "Formal dress", dressStatus: "completed", include: true },
  { dressId: 2, dressName: "Evening dress", dressStatus: "pending", include: false },
]

export const includedDresses: Omit<DeliverableDress, "include">[] = [
  { dressId: 1, dressName: "Formal dress", dressStatus: "completed" },
]
