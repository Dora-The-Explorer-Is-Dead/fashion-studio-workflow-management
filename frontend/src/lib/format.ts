/**
 * Formatting and conversion between API values and what the screens show.
 *
 * Rule of thumb for the backend integration: keep API data in its raw shape
 * (numbers, ISO strings, enum values) all the way to the component, and format
 * only at render time with these helpers. Never store pre-formatted strings
 * like "05 Dec" or "Rs. 12,000" in state or mocks.
 */
import type { ApiDate, ApiTimestamp, OrderDetail, PaymentStatus } from "@/services/types"

/** The studio's time zone. The database itself uses it for payroll rules. */
export const STUDIO_TIME_ZONE = "Asia/Karachi"
/** Pakistan has no daylight saving, so the offset is fixed. */
const STUDIO_UTC_OFFSET = "+05:00"

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

/* ------------------------------------------------------------------ */
/* Dates                                                               */
/* ------------------------------------------------------------------ */

/**
 * Format an ApiDate (DATE column) or ApiTimestamp for display: "20 Nov 2026".
 *
 * Accepts both shapes the backend can send:
 *   "2026-11-20"                 a plain calendar date (mocks, or a future
 *                                backend that stops converting DATE columns)
 *   "2026-11-19T19:00:00.000Z"   what the CURRENT backend sends for a DATE,
 *                                because node-postgres converts it to local
 *                                midnight on the server
 *
 * Timestamps are read in Asia/Karachi, which lands on the right calendar day
 * for a server running in Karachi or UTC. The permanent fix belongs in the
 * backend (one line in config/database.ts):
 *     import pg from "pg"; pg.types.setTypeParser(1082, (value) => value)
 * after which DATE columns arrive as "YYYY-MM-DD" and this keeps working.
 */
export function formatDate(
  value: ApiDate | ApiTimestamp | null | undefined,
  options: { withYear?: boolean } = {},
): string {
  if (!value) return "—"
  const { withYear = true } = options
  const format: Intl.DateTimeFormatOptions = {
    day: "2-digit",
    month: "short",
    ...(withYear && { year: "numeric" }),
  }

  const dateOnly = DATE_ONLY.exec(value)
  if (dateOnly) {
    // A bare calendar date has no time zone, so format it in UTC to keep the day.
    const [, y, m, d] = dateOnly
    const utc = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d)))
    return new Intl.DateTimeFormat("en-GB", { ...format, timeZone: "UTC" }).format(utc)
  }

  const instant = new Date(value)
  if (Number.isNaN(instant.getTime())) return "—"
  return new Intl.DateTimeFormat("en-GB", { ...format, timeZone: STUDIO_TIME_ZONE }).format(instant)
}

/** "05 Dec 2026, 17:20" in studio time. For TIMESTAMPTZ columns. */
export function formatDateTime(value: ApiTimestamp | null | undefined): string {
  if (!value) return "—"
  const instant = new Date(value)
  if (Number.isNaN(instant.getTime())) return "—"
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: STUDIO_TIME_ZONE,
  }).format(instant)
}

/** "17:20" in studio time. For check-in, check-out and work-session columns. */
export function formatTime(value: ApiTimestamp | null | undefined): string {
  if (!value) return "—"
  const instant = new Date(value)
  if (Number.isNaN(instant.getTime())) return "—"
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone: STUDIO_TIME_ZONE,
  }).format(instant)
}

/**
 * Today's date in studio time as "YYYY-MM-DD", the format every DATE field in a
 * request body expects. (en-CA happens to format dates as YYYY-MM-DD.)
 */
export function todayApiDate(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: STUDIO_TIME_ZONE }).format(new Date())
}

/**
 * Convert an ApiDate from a response back into "YYYY-MM-DD", e.g. to prefill an
 * <input type="date"> on an edit screen. Handles both shapes formatDate() does.
 */
export function toInputDate(value: ApiDate | null | undefined): string {
  if (!value) return ""
  if (DATE_ONLY.test(value)) return value
  const instant = new Date(value)
  if (Number.isNaN(instant.getTime())) return ""
  return new Intl.DateTimeFormat("en-CA", { timeZone: STUDIO_TIME_ZONE }).format(instant)
}

/**
 * Combine a date input ("2026-12-05") and a time input ("10:00") into the
 * TIMESTAMPTZ value the attendance check_in / check_out columns need:
 * "2026-12-05T10:00:00+05:00". Sending a bare "10:00" would be rejected.
 */
export function toApiTimestamp(date: string, time: string): ApiTimestamp {
  return `${date}T${time}:00${STUDIO_UTC_OFFSET}`
}

/* ------------------------------------------------------------------ */
/* Numbers and money                                                   */
/* ------------------------------------------------------------------ */

/**
 * Postgres NUMERIC arrives as a STRING through node-postgres unless the service
 * converts it. Today's services do convert (Number(row.amount)), but any new
 * endpoint that forgets will send "12000.00". Run money through this to be safe.
 */
export function toNumber(value: number | string | null | undefined): number {
  if (value === null || value === undefined || value === "") return 0
  const number = typeof value === "number" ? value : Number(value)
  return Number.isFinite(number) ? number : 0
}

/** "12,550" — grouped, at most 2 decimals. */
export function formatAmount(value: number | string | null | undefined): string {
  return toNumber(value).toLocaleString("en-US", { maximumFractionDigits: 2 })
}

/** "Rs. 12,550". */
export function formatMoney(value: number | string | null | undefined): string {
  return `Rs. ${formatAmount(value)}`
}

/* ------------------------------------------------------------------ */
/* Display references                                                  */
/* ------------------------------------------------------------------ */

/** The API identifies orders by integer orderId. "ORD-001" is display only. */
export function formatOrderRef(orderId: number): string {
  return `ORD-${String(orderId).padStart(3, "0")}`
}

/** The API identifies deliveries by integer deliveryId. "DEL-001" is display only. */
export function formatDeliveryRef(deliveryId: number): string {
  return `DEL-${String(deliveryId).padStart(3, "0")}`
}

/* ------------------------------------------------------------------ */
/* Order money summary                                                 */
/* ------------------------------------------------------------------ */

export type OrderSummary = {
  dressTotal: number
  deliveryTotal: number
  orderTotal: number
  totalPaid: number
  outstandingBalance: number
  paymentStatus: PaymentStatus
}

const cents = (value: number) => Math.round(value * 100)

/**
 * Totals for one order, matching database view v_order_payment_summary exactly:
 *   dress total     = agreed prices of NON-CANCELLED dresses only
 *   order total     = dress total + non-cancelled delivery charges
 *   outstanding     = order total - total paid
 * The API returns none of these, so derive them here instead of re-inventing
 * the formula per screen. GET /orders/:id has no deliveries, so pass their
 * charges in once a deliveries endpoint exists (until then they count as 0).
 * Arithmetic is done in whole paisa to avoid floating-point drift.
 */
export function summariseOrder(order: Pick<OrderDetail, "dresses" | "payments">, deliveryCharges = 0): OrderSummary {
  const dressCents = order.dresses
    .filter((dress) => dress.dressStatus !== "cancelled")
    .reduce((sum, dress) => sum + cents(toNumber(dress.agreedPrice)), 0)
  const deliveryCents = cents(deliveryCharges)
  const totalCents = dressCents + deliveryCents
  const paidCents = order.payments.reduce((sum, payment) => sum + cents(toNumber(payment.amount)), 0)

  // Same order of checks as the view's CASE expression.
  const paymentStatus: PaymentStatus =
    paidCents > totalCents
      ? "overpaid"
      : totalCents === 0
        ? "no_amount_due"
        : paidCents === totalCents
          ? "paid"
          : paidCents === 0
            ? "unpaid"
            : "partially_paid"

  return {
    dressTotal: dressCents / 100,
    deliveryTotal: deliveryCents / 100,
    orderTotal: totalCents / 100,
    totalPaid: paidCents / 100,
    outstandingBalance: (totalCents - paidCents) / 100,
    paymentStatus,
  }
}
