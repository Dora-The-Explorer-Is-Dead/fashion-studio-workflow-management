/**
 * Sample data shaped EXACTLY like the API response.
 *
 * Live replacement (responses are NOT wrapped: data is the record itself):
 *   ordersApi.list()          GET /api/orders       -> Order[]
 *   ordersApi.get(orderId)    GET /api/orders/:id   -> OrderDetail (with dresses + payments)
 *
 * Order 1 is in production with two dresses and one payment.
 * Order 2 is a draft being built through the create-order flow.
 * orderDate / createdAt are TIMESTAMPTZ (ISO instants); requiredDate is a DATE.
 */
import type { Order, OrderDetail } from "@/services/types"

/**
 * EXTRA FIELD, NOT RETURNED BY THE API: orderTotal.
 * GET /orders returns no money figures at all. The database already computes
 * them in view v_order_payment_summary (order_total, total_paid,
 * outstanding_balance, payment_status); the cleanest fix is for the list
 * endpoint to join that view. Until then the register cannot show a total
 * without one GET /orders/:id per row.
 */
export type OrderRow = Order & { orderTotal: number }

export const orders: OrderRow[] = [
  {
    orderId: 1,
    customerId: 1,
    customerName: "Ayesha Ahmed",
    orderDate: "2026-12-01T06:30:00.000Z",
    orderStatus: "in_production",
    requiredDate: "2026-12-25",
    notes: "Special occasion",
    createdAt: "2026-12-01T06:30:00.000Z",
    orderTotal: 100000,
  },
  {
    orderId: 2,
    customerId: 2,
    customerName: "Sara Ali",
    orderDate: "2026-12-05T08:10:00.000Z",
    orderStatus: "draft",
    requiredDate: "2026-12-12",
    notes: null,
    createdAt: "2026-12-05T08:10:00.000Z",
    orderTotal: 45000,
  },
]

/** GET /api/orders/1 — totals are NOT included; derive with summariseOrder(). */
export const orderDetail: OrderDetail = {
  ...orders[0],
  dresses: [
    {
      dressId: 1,
      wearerId: 1,
      wearerName: "Ayesha Ahmed",
      articleId: null,
      sizeChartSizeId: null,
      measurementId: 2,
      dressName: "Formal dress",
      sizingType: "custom",
      agreedPrice: 60000,
      requiredDate: "2026-12-25",
      designNotes: "Hand embroidery on the neckline",
      dressStatus: "in_production",
    },
    {
      dressId: 2,
      wearerId: 2,
      wearerName: "Sara Ahmed",
      articleId: 2,
      sizeChartSizeId: null,
      measurementId: null,
      dressName: "Evening dress",
      sizingType: "custom",
      agreedPrice: 40000,
      requiredDate: "2026-12-25",
      designNotes: null,
      dressStatus: "pending",
    },
  ],
  payments: [
    {
      paymentId: 1,
      amount: 65000,
      paymentDate: "2026-12-01T06:45:00.000Z",
      paymentMethod: "bank_transfer",
      transactionReference: "TX-001",
      notes: "Advance",
    },
  ],
}

/**
 * Dresses on draft order 2, shown on the review step. One custom and one
 * standard-size dress, to show both sizing rules: a standard dress carries a
 * sizeChartSizeId (here "M" from Studio Standard), a custom one must not.
 * Live: ordersApi.get(2).dresses
 */
export const draftDresses: OrderDetail["dresses"] = [
  {
    dressId: 3,
    wearerId: 2,
    wearerName: "Sara Ahmed",
    articleId: null,
    sizeChartSizeId: null,
    measurementId: null,
    dressName: "Evening dress",
    sizingType: "custom",
    agreedPrice: 30000,
    requiredDate: "2026-12-12",
    designNotes: null,
    dressStatus: "pending",
  },
  {
    dressId: 4,
    wearerId: 2,
    wearerName: "Sara Ahmed",
    articleId: 1,
    sizeChartSizeId: 3,
    measurementId: null,
    dressName: "Casual kurta",
    sizingType: "standard",
    agreedPrice: 15000,
    requiredDate: "2026-12-12",
    designNotes: null,
    dressStatus: "pending",
  },
]
