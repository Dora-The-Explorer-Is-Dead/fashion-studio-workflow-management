/**
 * Accounts (table app_user) and the audit log (table audit_log, filled by the
 * trg_audit_* triggers). The backend has login and /auth/me only: NO endpoints
 * yet to list, create or edit users, or to read the audit log.
 */
import type { AppUser, AuditRecord } from "@/services/types"

export const users: AppUser[] = [
  {
    userId: 1,
    fullName: "Studio Admin",
    email: "admin@example.com",
    role: "admin",
    employeeId: null,
    isActive: true,
    lastLoginAt: "2026-12-05T12:00:00.000Z",
  },
  {
    userId: 2,
    fullName: "Sales Staff",
    email: "sales@example.com",
    role: "sales",
    employeeId: null,
    isActive: true,
    lastLoginAt: null,
  },
]

/** recordId is the changed row's primary key as JSONB, e.g. { delivery_id: 2 }. */
export const auditRecords: AuditRecord[] = [
  {
    auditId: 2,
    userId: 1,
    userName: "Studio Admin",
    tableName: "delivery",
    recordId: { delivery_id: 2 },
    action: "UPDATE",
    changedAt: "2026-12-05T12:46:00.000Z",
  },
  {
    auditId: 1,
    userId: 1,
    userName: "Studio Admin",
    tableName: "employee_payroll",
    recordId: { payroll_id: 1 },
    action: "UPDATE",
    changedAt: "2026-12-05T12:40:00.000Z",
  },
]
