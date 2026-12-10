import { useState } from "react"
import { Link, Outlet } from "react-router-dom"
import { ChevronDown, LogOut, Menu } from "lucide-react"

import { SidebarNav } from "@/components/layout/SidebarNav"
import { Logo, StackedLogo } from "@/components/shared/Logo"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"

/**
 * App shell for every signed-in screen.
 *
 * BACKEND:
 *   - "Staff account" should show the signed-in user's name: authApi.me()
 *     -> GET /api/auth/me returns { userId, fullName, email, role }.
 *   - "Sign out" should call clearToken() from services/api.ts before going to
 *     /login. The backend has no logout endpoint: JWTs are stateless and simply
 *     expire after 8 hours, so clearing the token IS signing out.
 *   - Route protection belongs here: if getToken() is null, <Navigate to="/login" />.
 */
export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <div className="flex h-svh flex-col">
      <div className="flex min-h-0 flex-1">
        {/* Permanent icon rail: labels appear on hover. */}
        <aside className="bg-sidebar text-sidebar-foreground hidden w-[4.25rem] shrink-0 flex-col md:flex">
          <SidebarNav />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="bg-card relative flex h-14 shrink-0 items-center gap-2 border-b px-4">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMenuOpen(true)}
            >
              <Menu strokeWidth={1.5} />
              <span className="sr-only">Open menu</span>
            </Button>

            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <Link to="/dashboard" className="pointer-events-auto">
                <Logo wordmarkClassName="hidden lg:block" />
              </Link>
            </div>

            {/* Account menu sits hard right; sign out lives inside it. */}
            <DropdownMenu>
              <DropdownMenuTrigger className="hover:bg-accent focus-visible:ring-ring/50 relative z-10 ml-auto flex items-center gap-1.5 rounded-sm px-2 py-1.5 text-xs tracking-[0.14em] uppercase transition-colors focus-visible:ring-2 focus-visible:outline-none">
                Staff account
                <ChevronDown className="size-3.5" strokeWidth={1.5} />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-48">
                {/* GroupLabel throws outside a Group, so the group is required. */}
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="text-muted-foreground text-[10px] tracking-[0.18em] uppercase">
                    Signed in as staff
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    render={<Link to="/login" />}
                    className="gap-2 px-2 py-1.5 text-xs tracking-[0.14em] uppercase"
                  >
                    <LogOut className="size-4" strokeWidth={1.5} />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </header>

          <main className="flex-1 overflow-y-auto p-4 md:p-6">
            <Outlet />
          </main>
        </div>
      </div>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="left" className="gap-0" showCloseButton={false}>
          <SheetHeader className="h-16 justify-center border-b px-5">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <StackedLogo />
          </SheetHeader>
          <SidebarNav variant="full" onNavigate={() => setMenuOpen(false)} />
        </SheetContent>
      </Sheet>
    </div>
  )
}
