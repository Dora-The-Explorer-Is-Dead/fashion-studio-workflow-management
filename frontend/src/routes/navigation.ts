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

import type { Permission } from "@/lib/session"

export type NavItem = { title: string; path: string; icon: LucideIcon; permission: Permission }

/**
 * The rail is permanently narrow, so items are grouped to keep all fourteen
 * visible without scrolling. Each group is separated by a hairline.
 */
export const navGroups: NavItem[][] = [
  [
    { title: "Dashboard", path: "/dashboard", icon: LayoutDashboard, permission: "finance" },
    { title: "Orders", path: "/orders", icon: ClipboardList, permission: "payments" },
    { title: "Customers", path: "/customers", icon: Users, permission: "sales" },
    { title: "Wearers", path: "/wearers", icon: Shirt, permission: "measurements" },
  ],
  [
    { title: "Catalogue", path: "/catalogue", icon: BookOpen, permission: "sales" },
    { title: "Size charts", path: "/size-charts", icon: Ruler, permission: "sales" },
    { title: "Production", path: "/production", icon: Scissors, permission: "production" },
    { title: "Inventory", path: "/inventory", icon: Package, permission: "inventory" },
  ],
  [
    { title: "Employees", path: "/employees", icon: Contact, permission: "finance" },
    { title: "Attendance", path: "/attendance", icon: CalendarCheck, permission: "production" },
    { title: "Payroll", path: "/payroll", icon: Wallet, permission: "finance" },
  ],
  [
    { title: "Deliveries", path: "/deliveries", icon: Truck, permission: "sales" },
    { title: "Reports", path: "/reports", icon: ChartColumn, permission: "finance" },
    { title: "Administration", path: "/administration", icon: Settings, permission: "admin" },
  ],
]

/** Flat list, for anything that just needs every destination. */
export const navItems: NavItem[] = navGroups.flat()
