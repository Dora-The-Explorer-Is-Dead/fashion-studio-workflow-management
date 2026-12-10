import { getPool } from "../config/database.js";
import { camelRow, camelRows } from "../utils/rows.js";

const pool = () => getPool();

const reportViews = [
  "v_order_payment_summary",
  "v_production_progress",
  "v_employee_work_summary",
  "v_dress_material_cost",
  "v_dress_labour_cost",
  "v_delivery_summary",
  "v_payroll_summary",
  "v_employee_attendance_summary",
  "v_inventory_stock",
] as const;

export type ReportView = typeof reportViews[number];

const REPORT_COLUMNS: Record<
  ReportView,
  { idColumn: string; dateColumn?: string }
> = {
  v_order_payment_summary: { idColumn: "order_id", dateColumn: "order_date" },
  v_production_progress: { idColumn: "dress_id" },
  v_employee_work_summary: { idColumn: "employee_id" },
  v_dress_material_cost: { idColumn: "dress_id" },
  v_dress_labour_cost: { idColumn: "dress_id" },
  v_delivery_summary: { idColumn: "delivery_id", dateColumn: "scheduled_date" },
  v_payroll_summary: { idColumn: "payroll_id", dateColumn: "period_start" },
  v_employee_attendance_summary: {
    idColumn: "attendance_id",
    dateColumn: "attendance_date",
  },
  v_inventory_stock: { idColumn: "material_id" },
};

export async function getStudioDashboard() {
  const result = await pool().query(
    `SELECT * FROM v_studio_dashboard`,
  );

  return camelRow(result.rows[0] ?? {});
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
  const { idColumn, dateColumn } = REPORT_COLUMNS[view];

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
    conditions.push(`${dateColumn} < $${values.length}::date + 1`);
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

  return camelRows(result.rows);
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

  return camelRow(result.rows[0]);
}