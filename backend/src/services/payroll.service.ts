import { getPool } from "../config/database.js";

const query = (text: string, values?: unknown[]) =>
  getPool().query(text, values);

import { AppError } from "../middleware/error-handler.js";

export async function listPayroll(filters: {
  employeeId?: number;
  status?: string;
  from?: string;
  to?: string;
  limit: number;
  offset: number;
}) {
  const result = await query(
    `SELECT *
     FROM v_payroll_summary
     WHERE ($1::integer IS NULL OR employee_id = $1)
       AND ($2::text IS NULL OR payroll_status = $2)
       AND ($3::date IS NULL OR period_start >= $3)
       AND ($4::date IS NULL OR period_end <= $4)
     ORDER BY period_start DESC, employee_name
     LIMIT $5 OFFSET $6`,
    [
      filters.employeeId ?? null,
      filters.status ?? null,
      filters.from ?? null,
      filters.to ?? null,
      filters.limit,
      filters.offset,
    ],
  );

  return result.rows;
}

export async function getPayroll(id: number) {
  const result = await query(
    `SELECT *
     FROM v_payroll_summary
     WHERE payroll_id = $1`,
    [id],
  );

  if (!result.rowCount) {
    throw new AppError(404, "Payroll record not found");
  }

  return result.rows[0];
}

export async function generatePayroll(input: {
  employeeId: number;
  periodStart: string;
  periodEnd: string;
  deductions?: number;
  notes?: string | null;
}) {
  await query(
    `CALL sp_generate_weekly_payroll($1, $2::date, $3::date, $4, $5)`,
    [
      input.employeeId,
      input.periodStart,
      input.periodEnd,
      input.deductions ?? 0,
      input.notes ?? null,
    ],
  );

  const result = await query(
    `SELECT *
     FROM v_payroll_summary
     WHERE employee_id = $1
       AND period_start = $2::date
       AND period_end = $3::date
       AND payroll_status <> 'cancelled'
     ORDER BY payroll_id DESC
     LIMIT 1`,
    [input.employeeId, input.periodStart, input.periodEnd],
  );

  if (!result.rowCount) {
    throw new AppError(500, "Payroll procedure completed but no payroll record was found");
  }

  return result.rows[0];
}

export async function generateAllPayroll(input: {
  periodStart: string;
  periodEnd: string;
}) {
  await query(
    `CALL sp_generate_all_weekly_payroll($1::date, $2::date)`,
    [input.periodStart, input.periodEnd],
  );

  const result = await query(
    `SELECT *
     FROM v_payroll_summary
     WHERE period_start = $1::date
       AND period_end = $2::date
       AND payroll_status <> 'cancelled'
     ORDER BY employee_name`,
    [input.periodStart, input.periodEnd],
  );

  return result.rows;
}

export async function updatePayrollStatus(
  id: number,
  status: "approved" | "paid" | "cancelled",
  notes?: string | null,
) {
  const existing = await query(
    `SELECT payroll_status
     FROM employee_payroll
     WHERE payroll_id = $1`,
    [id],
  );

  if (!existing.rowCount) {
    throw new AppError(404, "Payroll record not found");
  }

  const currentStatus = existing.rows[0].payroll_status as string;

  const validTransitions: Record<string, string[]> = {
    draft: ["approved", "cancelled"],
    approved: ["paid", "cancelled"],
  };

  if (!validTransitions[currentStatus]?.includes(status)) {
    throw new AppError(
      409,
      `Payroll cannot transition from ${currentStatus} to ${status}`,
    );
  }

  const result = await query(
    `UPDATE employee_payroll
     SET payroll_status = $2,
         notes = CASE WHEN $3::boolean THEN $4 ELSE notes END
     WHERE payroll_id = $1
     RETURNING payroll_id`,
    [id, status, notes !== undefined, notes ?? null],
  );

  return getPayroll(result.rows[0].payroll_id);
}

export async function getPayrollSummary(filters: {
  from?: string;
  to?: string;
}) {
  const result = await query(
    `SELECT
       COUNT(*) FILTER (WHERE payroll_status = 'draft') AS draft_count,
       COUNT(*) FILTER (WHERE payroll_status = 'approved') AS approved_count,
       COUNT(*) FILTER (WHERE payroll_status = 'paid') AS paid_count,
       COUNT(*) FILTER (WHERE payroll_status = 'cancelled') AS cancelled_count,
       COALESCE(SUM(net_payable) FILTER (WHERE payroll_status = 'draft'), 0) AS pending_approval_total,
       COALESCE(SUM(net_payable) FILTER (WHERE payroll_status = 'approved'), 0) AS outstanding_total,
       COALESCE(SUM(net_payable) FILTER (WHERE payroll_status = 'paid'), 0) AS paid_total
     FROM employee_payroll
     WHERE ($1::date IS NULL OR period_start >= $1)
       AND ($2::date IS NULL OR period_end <= $2)`,
    [filters.from ?? null, filters.to ?? null],
  );

  return result.rows[0];
}