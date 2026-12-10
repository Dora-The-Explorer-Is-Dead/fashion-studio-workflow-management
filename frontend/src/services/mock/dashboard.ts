/**
 * NO ENDPOINT YET. The figures come from view v_studio_dashboard, a single row
 * of counts. Field names here are its columns, camelCased.
 */
import { orders } from "@/services/mock/orders"

export const dashboardStats = {
  /** v_studio_dashboard.active_orders */
  activeOrders: 12,
  /** v_studio_dashboard.dresses_in_production */
  dressesInProduction: 18,
  /** v_studio_dashboard.outstanding_customer_payments */
  outstandingCustomerPayments: 350000,
  /** v_studio_dashboard.low_stock_materials */
  lowStockMaterials: 4,
}

/**
 * Orders needing attention. Live, this can come from the existing endpoint:
 * ordersApi.list() filtered to open statuses and sorted by requiredDate.
 */
export const attentionOrders = orders.filter((order) => order.orderStatus !== "completed" && order.orderStatus !== "cancelled")
