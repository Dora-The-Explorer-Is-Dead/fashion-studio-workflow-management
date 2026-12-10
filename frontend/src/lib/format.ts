/**
 * Formatting and conversion between API values and what the screens show.
 *
 * Rule of thumb for the backend integration: keep API data in its raw shape
 * (numbers, ISO strings, enum values) all the way to the component, and format
 * only at render time with these helpers. Never store pre-formatted strings
 * like "05 Dec" or "Rs. 12,000" in state or mocks.
 */
import type { ApiDate, ApiTimestamp } from "@/services/types"

/** The studio's time zone. The database itself uses it for payroll rules. */
export const STUDIO_TIME_ZONE = "Asia/Karachi"
/** Pakistan has no daylight saving, so the offset is fixed. */
const STUDIO_UTC_OFFSET = "+05:00"

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/

/* ------------------------------------------------------------------ */
/* Dates                                                               */
/* ------------------------------------------------------------------ */

/**
 * Format a DATE ("2026-11-20") or a timestamp for display: "20 Nov 2026".
 * Timestamps are shown in Asia/Karachi whatever the browser's zone.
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

/** A YYYY-MM-DD date moved by a number of days. */
export function addDays(date: string, days: number): string {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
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
