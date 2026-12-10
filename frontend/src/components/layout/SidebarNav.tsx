import { NavLink } from "react-router-dom"

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { navGroups } from "@/routes/navigation"

type SidebarNavProps = {
  /** "rail" is the permanent desktop icon strip; "full" is the mobile sheet. */
  variant?: "rail" | "full"
  onNavigate?: () => void
}

const railLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex h-9 items-center justify-center border-l-2 border-transparent text-sidebar-foreground/65 transition-colors",
    "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
    isActive && "border-gold-soft bg-sidebar-accent text-gold-soft"
  )

const fullLink = ({ isActive }: { isActive: boolean }) =>
  cn(
    "flex h-10 items-center gap-3 border-l-2 border-transparent px-4 text-xs tracking-[0.14em] whitespace-nowrap uppercase transition-colors hover:bg-accent",
    isActive && "border-primary bg-accent text-primary font-medium"
  )

/**
 * Every item is shown to every user today. Once login is wired, filter by
 * the user's role (authApi.me().role) so nobody is offered a screen whose
 * writes the backend will refuse with 403. Current backend write permissions:
 *   customers, wearers, catalogue, orders, dresses  -> admin, manager, sales
 *   payments                                        -> + accounts
 *   size chart activation                           -> admin, manager only
 */
export function SidebarNav({ variant = "rail", onNavigate }: SidebarNavProps) {
  const isRail = variant === "rail"

  return (
    <nav
      aria-label="Main"
      className={cn(
        "flex flex-1 flex-col overflow-x-hidden overflow-y-auto",
        isRail ? "gap-1.5 py-3" : "gap-1 py-3"
      )}
    >
      {navGroups.map((group, groupIndex) => (
        <div
          key={groupIndex}
          className={cn(
            "flex flex-col",
            groupIndex > 0 &&
              (isRail
                ? "border-sidebar-border mt-1.5 border-t pt-1.5"
                : "mt-1 border-t pt-1")
          )}
        >
          {group.map(({ title, path, icon: Icon }) => {
            const link = (
              <NavLink
                to={path}
                onClick={onNavigate}
                aria-label={title}
                className={isRail ? railLink : fullLink}
              >
                <Icon className={isRail ? "size-[18px]" : "size-4 shrink-0"} strokeWidth={1.5} />
                {!isRail && title}
              </NavLink>
            )

            if (!isRail) return <div key={path}>{link}</div>

            return (
              <Tooltip key={path}>
                <TooltipTrigger render={<div />}>{link}</TooltipTrigger>
                <TooltipContent side="right">{title}</TooltipContent>
              </Tooltip>
            )
          })}
        </div>
      ))}
    </nav>
  )
}
