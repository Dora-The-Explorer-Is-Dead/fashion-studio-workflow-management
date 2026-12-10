import {
  BookOpen,
  CalendarCheck,
  ChartColumn,
  ClipboardList,
  Contact,
  LayoutDashboard,
  Package,
  Ruler,
  Scissors,
  Settings,
  Shirt,
  Truck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { title: string; path: string; icon: LucideIcon }

/**
 * The rail is permanently narrow, so items are grouped to keep all fourteen
 * visible without scrolling. Each group is separated by a hairline.
 */
export const navGroups: NavItem[][] = [
  [
    { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
    { title: "Orders", path: "/orders", icon: ClipboardList },
    { title: "Customers", path: "/customers", icon: Users },
    { title: "Wearers", path: "/wearers", icon: Shirt },
  ],
  [
    { title: "Catalogue", path: "/catalogue", icon: BookOpen },
    { title: "Size charts", path: "/size-charts", icon: Ruler },
    { title: "Production", path: "/production", icon: Scissors },
    { title: "Inventory", path: "/inventory", icon: Package },
  ],
  [
    { title: "Employees", path: "/employees", icon: Contact },
    { title: "Attendance", path: "/attendance", icon: CalendarCheck },
    { title: "Payroll", path: "/payroll", icon: Wallet },
  ],
  [
    { title: "Deliveries", path: "/deliveries", icon: Truck },
    { title: "Reports", path: "/reports", icon: ChartColumn },
    { title: "Administration", path: "/administration", icon: Settings },
  ],
]

/** Flat list, for anything that just needs every destination. */
export const navItems: NavItem[] = navGroups.flat()
