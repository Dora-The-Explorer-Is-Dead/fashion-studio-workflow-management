import { useQuery } from "@tanstack/react-query"

import { getToken } from "@/services/api"
import { authApi } from "@/services/resources"
import type { UserRole } from "@/services/types"

/** The signed-in user, restored from the stored token after a reload. */
export function useSession() {
  return useQuery({ queryKey: ["me"], queryFn: authApi.me, enabled: getToken() !== null, staleTime: Infinity })
}

/**
 * Who may open or change what. Mirrors authorize() in the backend routes,
 * which is what actually enforces it; this only hides what would be refused.
 */
export const ROLES = {
  sales: ["admin", "manager", "sales"],
  payments: ["admin", "manager", "sales", "accounts"],
  measurements: ["admin", "manager", "sales", "production"],
  production: ["admin", "manager", "production"],
  inventory: ["admin", "manager", "inventory"],
  staff: ["admin", "manager"],
  finance: ["admin", "manager", "accounts"],
  admin: ["admin"],
} satisfies Record<string, UserRole[]>

export type Permission = keyof typeof ROLES

export const roleCan = (role: UserRole | undefined, permission: Permission) =>
  role !== undefined && (ROLES[permission] as UserRole[]).includes(role)

/** const can = useCan(); can("sales") */
export function useCan() {
  const role = useSession().data?.role
  return (permission: Permission) => roleCan(role, permission)
}
