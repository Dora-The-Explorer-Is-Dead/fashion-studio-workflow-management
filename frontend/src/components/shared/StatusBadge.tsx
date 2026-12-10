import { Badge } from "@/components/ui/badge"
import { statusLabel } from "@/lib/enums"
import { cn } from "@/lib/utils"

/** Gold / violet / terracotta / rose, to stay inside the gold-and-purple palette. */
const tones = {
  good: "bg-[#ece1bd] text-[#5d4812]",
  progress: "bg-[#e8dff3] text-[#4b2d63]",
  waiting: "bg-[#f7e3cc] text-[#885218]",
  bad: "bg-[#f5dbdf] text-[#8c2336]",
  neutral: "bg-[#efebe3] text-[#5f5869]",
} as const

type Tone = keyof typeof tones

/**
 * Tone for each RAW status value the API sends (see lib/enums.ts for labels).
 * Anything not listed renders neutral, so a new backend status never breaks
 * the badge; it just shows in grey until it is added here.
 */
const toneByStatus: Record<string, Tone> = {
  // Done / healthy
  active: "good",
  approved: "good",
  completed: "good",
  confirmed: "good",
  delivered: "good",
  in_stock: "good",
  on_track: "good",
  paid: "good",
  present: "good",
  ready: "good",
  // Moving
  assigned: "progress",
  dispatched: "progress",
  in_production: "progress",
  in_progress: "progress",
  partially_paid: "progress",
  // Needs attention soon
  leave: "waiting",
  low_stock: "waiting",
  not_scheduled: "waiting",
  overpaid: "waiting",
  pending: "waiting",
  stage_delayed: "waiting",
  unpaid: "waiting",
  // Problem
  absent: "bad",
  failed: "bad",
  negative_stock: "bad",
  out_of_stock: "bad",
  overdue: "bad",
  rework_required: "bad",
  // Draft, cancelled, inactive, holiday, no_amount_due fall through to neutral.
}

/**
 * Accepts the API's raw value ("in_production"). It also tolerates a display
 * label ("In production") by normalising it, so older call sites keep working.
 */
function normalise(status: string): string {
  return status.trim().toLowerCase().replace(/[\s-]+/g, "_")
}

export function StatusBadge({ status }: { status: string }) {
  const value = normalise(status)
  return (
    <Badge
      variant="secondary"
      className={cn("text-[10px] tracking-[0.1em] uppercase", tones[toneByStatus[value] ?? "neutral"])}
    >
      {statusLabel(value)}
    </Badge>
  )
}
