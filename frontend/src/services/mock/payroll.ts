/**
 * NO ENDPOINT YET. Table employee_payroll, view v_payroll_summary,
 * procedures sp_generate_weekly_payroll / sp_update_payroll_status.
 *
 * netPayable is a GENERATED column in the database:
 *     regularWages + overtimeEarnings + pieceEarnings - deductions
 * The old sample showed 12,000 + 1,050 + 0 = 12,550 with no deductions, which
 * did not add up; the 500 deduction was only on the details screen.
 */
import type { Payroll } from "@/services/types"

export const payrolls: Payroll[] = [
  {
    payrollId: 1,
    employeeId: 1,
    employeeName: "Ahmed Khan",
    periodStart: "2026-11-23",
    periodEnd: "2026-11-29",
    regularWages: 12000,
    overtimeEarnings: 1050,
    pieceEarnings: 0,
    deductions: 500,
    netPayable: 12550,
    payrollStatus: "paid",
    paidAt: "2026-11-30T07:00:00.000Z",
    notes: "Weekly payroll",
  },
  {
    payrollId: 2,
    employeeId: 2,
    employeeName: "Bilal Ali",
    periodStart: "2026-11-23",
    periodEnd: "2026-11-29",
    regularWages: 0,
    overtimeEarnings: 0,
    pieceEarnings: 0,
    deductions: 0,
    netPayable: 0,
    payrollStatus: "draft",
    paidAt: null,
    notes: null,
  },
]
