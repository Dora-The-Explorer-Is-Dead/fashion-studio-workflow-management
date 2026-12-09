import { getPool } from "../config/database.js";

const pool = () => getPool();

const reportViews = [
  "v_order_payment_summary",
  "v_production_progress",
  "v_employee_work_summary",
  "v_dress_material_cost",
  "v_dress_labour_cost",
  "v_delivery_summary",
] as const;

type ReportView = typeof reportViews[number];

export async function getStudioDashboard() {
  const result = await pool().query(
    `SELECT * FROM v_studio_dashboard`,
  );

  return result.rows[0] ?? {};
}

export async function getReport(
  view: ReportView,
  filters: {
    id?: number;
    from?: string;
    to?: string;
    limit: number;
    offset: number;
  },
) {
  // The view name is selected only from this fixed allowlist.
  const dateColumn = view === "v_order_payment_summary"
    ? "order_date"
    : view === "v_delivery_summary"
      ? "scheduled_date"
      : null;

  const idColumn = view === "v_order_payment_summary"
    ? "order_id"
    : view === "v_production_progress" ||
        view === "v_dress_material_cost" ||
        view === "v_dress_labour_cost"
      ? "dress_id"
      : view === "v_employee_work_summary"
        ? "employee_id"
        : "delivery_id";

  const conditions: string[] = [];
  const values: unknown[] = [];

  if (filters.id !== undefined) {
    values.push(filters.id);
    conditions.push(`${idColumn} = $${values.length}`);
  }

  if (dateColumn && filters.from) {
    values.push(filters.from);
    conditions.push(`${dateColumn} >= $${values.length}::date`);
  }

  if (dateColumn && filters.to) {
    values.push(filters.to);
    conditions.push(`${dateColumn} <= $${values.length}::date`);
  }

  values.push(filters.limit);
  const limitPosition = values.length;

  values.push(filters.offset);
  const offsetPosition = values.length;

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";

  const result = await pool().query(
    `SELECT *
     FROM ${view}
     ${where}
     ORDER BY 1 DESC
     LIMIT $${limitPosition} OFFSET $${offsetPosition}`,
    values,
  );

  return result.rows;
}

export async function getFinancialOverview() {
  const result = await pool().query(
    `SELECT
       (SELECT COALESCE(SUM(total_paid), 0)
        FROM v_order_payment_summary) AS customer_payments_received,

       (SELECT COALESCE(SUM(outstanding_balance), 0)
        FROM v_order_payment_summary
        WHERE outstanding_balance > 0) AS customer_outstanding,

       (SELECT COALESCE(SUM(total_material_cost), 0)
        FROM v_dress_material_cost
        WHERE costing_status = 'recorded') AS recorded_material_cost,

       (SELECT COALESCE(SUM(total_labour_hours), 0)
        FROM v_dress_labour_cost) AS recorded_labour_hours,

       (SELECT COALESCE(SUM(amount_paid), 0)
        FROM v_payroll_summary) AS payroll_paid,

       (SELECT COALESCE(SUM(outstanding_amount), 0)
        FROM v_payroll_summary) AS payroll_outstanding`,
  );

  return result.rows[0];
}