import type { ReactNode } from "react"
import { Link } from "react-router-dom"

import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Variant = "default" | "outline"

const buttonClass = (variant: Variant) =>
  cn(
    "h-10 rounded-sm px-5 text-xs tracking-[0.16em] uppercase",
    variant === "outline" &&
      "border-foreground bg-transparent text-foreground hover:bg-foreground hover:text-background",
  )

/** Header button that opens another screen. */
export function ActionButton({ label, to, variant = "default" }: { label: string; to: string; variant?: Variant }) {
  return (
    <Link to={to} className={cn(buttonVariants({ variant, size: "lg" }), buttonClass(variant))}>
      {label}
    </Link>
  )
}

type CommandButtonProps = {
  children: ReactNode
  variant?: Variant
  disabled?: boolean
  onClick?: () => void
  /** Submit buttons: read by FormScreen to know which one was pressed. */
  type?: "button" | "submit"
  value?: string
}

/** Header button that does something: runs an action or submits the form. */
export function CommandButton({ variant = "default", type = "button", ...props }: CommandButtonProps) {
  return <Button type={type} variant={variant} size="lg" className={buttonClass(variant)} {...props} />
}
