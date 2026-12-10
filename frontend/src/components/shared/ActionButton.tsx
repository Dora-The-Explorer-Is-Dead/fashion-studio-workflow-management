import { Link, useNavigate } from "react-router-dom"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const buttonClass = (variant: "default" | "outline") =>
  cn(
    "h-10 rounded-sm px-5 text-xs tracking-[0.16em] uppercase",
    variant === "outline" &&
      "border-foreground bg-transparent text-foreground hover:bg-foreground hover:text-background",
  )

/**
 * BACKEND: `demoSave` marks every button that should become a real submit.
 * To wire one, replace it with a <Button type="submit"> inside the page's
 * <form>, run the mutation from services/resources.ts, toast the result
 * (toast.success / toast.error(error.message)), and navigate on success.
 * Search the codebase for "demoSave" to find every save still faked.
 */
type ActionButtonProps = {
  label: string
  /** Screen to open. Without it the button only says it is not built yet. */
  to?: string
  /** Pretend to save: show a demo notice, then open `to`. */
  demoSave?: boolean
  variant?: "default" | "outline"
}

export function ActionButton({ label, to, demoSave, variant = "default" }: ActionButtonProps) {
  const navigate = useNavigate()

  if (to && !demoSave) {
    return (
      <Link to={to} className={cn(buttonVariants({ variant, size: "lg" }), buttonClass(variant))}>
        {label}
      </Link>
    )
  }

  const handleClick = () => {
    if (!to) {
      toast.info(`"${label}" is not built yet`)
      return
    }
    toast.info("Demo only: nothing was saved")
    navigate(to)
  }

  return (
    <Button variant={variant} size="lg" className={buttonClass(variant)} onClick={handleClick}>
      {label}
    </Button>
  )
}
