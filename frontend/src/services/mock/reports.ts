/**
 * NO ENDPOINT YET. Each report is one database view; `view` is its exact name
 * in database/views.sql, so a backend route can expose it directly.
 */
export const reports = [
  { name: "Order payments", source: "Order payment summary", view: "v_order_payment_summary" },
  { name: "Production progress", source: "Production progress", view: "v_production_progress" },
  { name: "Material costing", source: "Dress material cost", view: "v_dress_material_cost" },
  { name: "Labour costing", source: "Dress labour cost", view: "v_dress_labour_cost" },
  { name: "Attendance and payroll", source: "Payroll summary", view: "v_payroll_summary" },
]
