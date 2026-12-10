/**
 * Display labels for every enum the backend and database use.
 *
 * The API sends and expects the raw VALUES on the left (e.g. "in_production").
 * Screens show the LABELS on the right. Never send a label to the API.
 *
 * Values come from the CHECK constraints in database/schema.sql and the
 * derived-status CASE expressions in database/views.sql. If a constraint
 * changes there, update the matching map here and the union in services/types.ts.
 */
import type {
  AssignmentStatus,
  AttendanceStatus,
  CompensationType,
  DeliveryMethod,
  DeliveryStatus,
  DressStatus,
  InventoryTransactionType,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PayrollStatus,
  ProductionHealth,
  SizingType,
  StageStatus,
  StockStatus,
  UserRole,
} from "@/services/types"

export type SelectOption = { value: string; label: string }

/** Turn a label map into <select> options, keeping the map's order. */
export function toOptions<T extends string>(labels: Record<T, string>): SelectOption[] {
  return (Object.entries(labels) as [T, string][]).map(([value, label]) => ({ value, label }))
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  draft: "Draft",
  confirmed: "Confirmed",
  in_production: "In production",
  completed: "Completed",
  cancelled: "Cancelled",
}

export const DRESS_STATUS_LABELS: Record<DressStatus, string> = {
  pending: "Pending",
  in_production: "In production",
  completed: "Completed",
  cancelled: "Cancelled",
}

export const SIZING_TYPE_LABELS: Record<SizingType, string> = {
  custom: "Custom",
  standard: "Standard",
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: "Cash",
  bank_transfer: "Bank transfer",
  card: "Card",
  other: "Other",
}

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  partially_paid: "Partially paid",
  paid: "Paid",
  overpaid: "Overpaid",
  no_amount_due: "No amount due",
}

export const STAGE_STATUS_LABELS: Record<StageStatus, string> = {
  pending: "Pending",
  in_progress: "In progress",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
}

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
  assigned: "Assigned",
  in_progress: "In progress",
  completed: "Completed",
  cancelled: "Cancelled",
}

export const COMPENSATION_TYPE_LABELS: Record<CompensationType, string> = {
  wage: "Wage",
  piece_rate: "Piece rate",
}

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  present: "Present",
  absent: "Absent",
  leave: "Leave",
  holiday: "Holiday",
}

export const PAYROLL_STATUS_LABELS: Record<PayrollStatus, string> = {
  draft: "Draft",
  approved: "Approved",
  paid: "Paid",
  cancelled: "Cancelled",
}

export const INVENTORY_TRANSACTION_LABELS: Record<InventoryTransactionType, string> = {
  opening_stock: "Opening stock",
  purchase: "Purchase",
  consumption: "Consumption",
  production_return: "Return from production",
  supplier_return: "Return to supplier",
  wastage: "Wastage",
  adjustment_in: "Adjustment (add)",
  adjustment_out: "Adjustment (remove)",
}

/** Transaction types that ADD stock. Quantity is always sent positive. */
export const STOCK_INCREASING: ReadonlySet<InventoryTransactionType> = new Set([
  "opening_stock",
  "purchase",
  "production_return",
  "adjustment_in",
])

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  pickup: "Pickup",
  domestic: "Domestic",
  international: "International",
}

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  pending: "Pending",
  ready: "Ready",
  dispatched: "Dispatched",
  delivered: "Delivered",
  failed: "Failed",
  cancelled: "Cancelled",
}

export const STOCK_STATUS_LABELS: Record<StockStatus, string> = {
  in_stock: "In stock",
  low_stock: "Low stock",
  out_of_stock: "Out of stock",
  negative_stock: "Negative stock",
}

export const PRODUCTION_HEALTH_LABELS: Record<ProductionHealth, string> = {
  on_track: "On track",
  not_scheduled: "Not scheduled",
  stage_delayed: "Stage delayed",
  overdue: "Overdue",
  rework_required: "Rework required",
  completed: "Completed",
  cancelled: "Cancelled",
}

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: "Admin",
  manager: "Manager",
  sales: "Sales",
  production: "Production",
  inventory: "Inventory",
  accounts: "Accounts",
}

/** For boolean isActive columns shown as a status badge. */
export const ACTIVE_LABELS = { active: "Active", inactive: "Inactive" } as const
export const activeStatus = (isActive: boolean) => (isActive ? "active" : "inactive")

/**
 * One lookup for StatusBadge. Several enums share a value with the same meaning
 * ("completed", "cancelled", "pending"), so merging them is safe; where a value
 * repeats, the labels above are identical.
 */
export const STATUS_LABELS: Record<string, string> = {
  ...ORDER_STATUS_LABELS,
  ...DRESS_STATUS_LABELS,
  ...PAYMENT_STATUS_LABELS,
  ...STAGE_STATUS_LABELS,
  ...ASSIGNMENT_STATUS_LABELS,
  ...ATTENDANCE_STATUS_LABELS,
  ...PAYROLL_STATUS_LABELS,
  ...DELIVERY_STATUS_LABELS,
  ...STOCK_STATUS_LABELS,
  ...PRODUCTION_HEALTH_LABELS,
  ...ACTIVE_LABELS,
}

/** Fallback for any value missing from the maps: "rework_required" -> "Rework required". */
export function humanize(value: string): string {
  const text = value.replace(/_/g, " ").trim()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function statusLabel(value: string): string {
  return STATUS_LABELS[value] ?? humanize(value)
}

/* ------------------------------------------------------------------ */
/* Order status state machine (trigger fn_validate_order_status)       */
/* ------------------------------------------------------------------ */

const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  draft: ["confirmed", "cancelled"],
  confirmed: ["in_production", "cancelled"],
  in_production: ["completed"],
  completed: [],
  cancelled: [],
}

/**
 * Whether the database will accept this order status change. Check it before
 * calling PATCH /orders/:id/status: a rejected change currently comes back as
 * a bare 500 with no reason, so the UI must prevent it rather than explain it.
 * This checks the transition only; the trigger also needs, for "confirmed",
 * every non-cancelled dress to have a garment measurement.
 */
export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to)
}

export function nextOrderStatuses(from: OrderStatus): OrderStatus[] {
  return ORDER_TRANSITIONS[from]
}
