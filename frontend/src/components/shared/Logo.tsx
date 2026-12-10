import { cn } from "@/lib/utils"

export function ButterflyMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn("size-8", className)}
    >
      <path d="M24 23C19 10 8 6 6 13c-2 7 7 12 18 11Z" />
      <path d="M24 23C29 10 40 6 42 13c2 7-7 12-18 11Z" />
      <path d="M24 25c-7 1-15 6-12 13 3 5 10-2 12-10Z" />
      <path d="M24 25c7 1 15 6 12 13-3 5-10-2-12-10Z" />
      <path d="M24 20v16M24 20c-1-5-3-7-5-8M24 20c1-5 3-7 5-8" />
    </svg>
  )
}

type LogoProps = {
  className?: string
  /** Extra classes on the two wordmarks, so a caller can hide them when narrow. */
  wordmarkClassName?: string
}

/**
 * Header lockup: HAFSA MALIK — butterfly — STUDIO WORKSPACE, read as one
 * centred line.
 */
export function Logo({ className, wordmarkClassName }: LogoProps) {
  return (
    <div className={cn("flex items-center gap-4 leading-none", className)}>
      <p
        className={cn(
          "font-heading text-sm tracking-[0.3em] whitespace-nowrap",
          wordmarkClassName
        )}
      >
        HAFSA MALIK
      </p>
      <ButterflyMark className="text-gold size-7 shrink-0" />
      <p
        className={cn(
          "text-muted-foreground text-sm tracking-[0.3em] whitespace-nowrap uppercase",
          wordmarkClassName
        )}
      >
        Studio workspace
      </p>
    </div>
  )
}

/** Stacked lockup, for the mobile menu sheet. */
export function StackedLogo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <ButterflyMark className="text-gold" />
      <div className="leading-none">
        <p className="font-heading text-base tracking-[0.26em] whitespace-nowrap">HAFSA MALIK</p>
        <p className="text-muted-foreground mt-1.5 text-[10px] tracking-[0.3em] whitespace-nowrap uppercase">
          Studio workspace
        </p>
      </div>
    </div>
  )
}
