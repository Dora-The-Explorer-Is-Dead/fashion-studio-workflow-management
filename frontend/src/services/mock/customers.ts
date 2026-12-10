/**
 * Sample data shaped EXACTLY like the API response, so a screen can swap this
 * import for a resources.ts call without changing anything else.
 *
 * Live replacement:  customersApi.list() / customersApi.get(customerId)
 *   GET /api/customers      -> data.customers  (note: WRAPPED, unlike orders)
 *   GET /api/customers/:id  -> data.customer
 *
 * Dates here are "YYYY-MM-DD" for readability; the live API sends DATE columns
 * as full timestamps. formatDate() in lib/format renders both correctly.
 */
import { orders } from "@/services/mock/orders"
import type { Customer, Order } from "@/services/types"

/**
 * EXTRA FIELD, NOT RETURNED BY THE API: orderCount.
 * GET /customers has no order count. Either the backend adds one
 * (LEFT JOIN customer_order ... COUNT(*)) or the column is dropped.
 */
export type CustomerRow = Customer & { orderCount: number }

export const customers: CustomerRow[] = [
  {
    customerId: 1,
    fullName: "Ayesha Ahmed",
    phone: "03000000001",
    email: "ayesha@example.com",
    address: "Karachi",
    orderCount: 1,
  },
  {
    customerId: 2,
    fullName: "Sara Ali",
    phone: "03000000002",
    email: "sara@example.com",
    address: null,
    orderCount: 1,
  },
]

/** Live: ordersApi.list({ customerId }) — GET /api/orders?customerId=1 */
export const orderHistory: Order[] = orders.filter((order) => order.customerId === 1)
