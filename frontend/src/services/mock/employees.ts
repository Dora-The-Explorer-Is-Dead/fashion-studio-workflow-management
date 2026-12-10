/**
 * NO ENDPOINT YET. Tables employee and employee_compensation exist.
 * Shapes follow services/types.ts.
 */
import type { Employee, EmployeeCompensation } from "@/services/types"

export const employees: Employee[] = [
  {
    employeeId: 1,
    fullName: "Ahmed Khan",
    phone: "03000000003",
    address: "Karachi",
    jobTitle: "Master Cutter",
    compensationType: "wage",
    hireDate: "2026-11-05",
    isActive: true,
    notes: null,
  },
  {
    employeeId: 2,
    fullName: "Bilal Ali",
    phone: null,
    address: null,
    jobTitle: "Tailor",
    compensationType: "piece_rate",
    hireDate: "2026-11-10",
    isActive: true,
    notes: null,
  },
]

/** Employee 1's agreements. effectiveTo null = the current (open) one; only one may be open. */
export const compensationHistory: EmployeeCompensation[] = [
  {
    compensationId: 1,
    employeeId: 1,
    weeklyWage: 12000,
    overtimeHourlyRate: 300,
    effectiveFrom: "2026-11-05",
    effectiveTo: null,
    notes: null,
  },
]
