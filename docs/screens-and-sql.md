# Screens and the SQL behind them

Numbers match the wireframes. The full queries are in `backend/src/services/`, one file per module. Wireframe 49 (empty, error, confirm and loading states) is built into every screen.

| Screen | SQL | CRUD |
|---|---|---|
| 1 Dashboard | `SELECT * FROM v_studio_dashboard`; orders joined to `v_order_payment_summary` | R |
| 2 Orders | `customer_order` ⨝ `customer` ⨝ `v_order_payment_summary` | R |
| 3 Create order | `INSERT INTO customer_order` (`trg_validate_order_status` requires draft) | C |
| 4 Add dress | `INSERT INTO dress` and `dress_measurement` in one transaction | C |
| 5 Review and confirm | `CALL sp_confirm_order`; `DELETE FROM dress_measurement`, `dress` (blocked after confirmation by `trg_protect_dress_measurement`) | R U D |
| 6 Order details | `v_order_payment_summary`, `dress`, `payment`; `CALL sp_cancel_order` | R U |
| 7 Record payment | `INSERT INTO payment` | C |
| 8–10 Customers | `SELECT`, `INSERT`, `UPDATE`, `DELETE` on `customer` (`fk_order_customer` blocks deleting one with orders) | C R U D |
| 11–13 Wearers | `SELECT`, `INSERT`, `UPDATE` on `wearer`; `INSERT INTO measurement` keeps history | C R U |
| 14–16 Catalogue | `collection`, `article` | C R U D |
| 17–18 Size charts | `size_chart`; `size_chart_size` with JSONB measurements | C R U D |
| 19 Production board | `SELECT * FROM v_production_progress` | R |
| 20 Dress workflow | `v_production_progress`, `v_dress_material_cost`, `v_dress_labour_cost`; `INSERT INTO dress_production_stage`; `CALL sp_start_production` | C R U |
| 21 Stage details | `UPDATE dress_production_stage` (`trg_validate_production_stage` stamps times); `CALL sp_complete_production_stage`, which also completes the dress and order | R U |
| 22 Assign employee | `INSERT INTO production_assignment ... SELECT compensation_type FROM employee` | C |
| 23 Work session | `INSERT` / `UPDATE employee_work_session` (`trg_validate_work_session` blocks overlaps); `UPDATE production_assignment` | C R U |
| 24 Rework | `INSERT INTO dress_production_stage`; the retry sets `resolved_by_stage_id` when completed | C |
| 25–27 Employees | `employee`, with the first `employee_compensation` in the same transaction | C R U |
| 28 Compensation | `UPDATE` closes the old agreement, `INSERT` opens the new one (`trg_validate_employee_compensation`) | C U |
| 29–30 Attendance | `v_employee_attendance_summary`; `INSERT` / `UPDATE employee_attendance` | C R U |
| 31–33 Materials | `v_inventory_stock`; `material` | C R U D |
| 34 Stock transaction | `CALL sp_record_inventory_transaction` | C |
| 35–36 Suppliers | `supplier`; purchases from `inventory_transaction` | C R U D |
| 37–39 Payroll | `v_payroll_summary`; `CALL sp_generate_weekly_payroll`, `sp_generate_all_weekly_payroll`, `sp_update_payroll_status` (amounts from `fn_calculate_weekly_payroll`) | C R U |
| 40–43 Deliveries | `v_delivery_summary`; `INSERT INTO delivery`, `delivery_item`; `UPDATE delivery` (`trg_validate_delivery`); `DELETE FROM delivery_item` | C R U D |
| 44 Reports | One view each; nine reports in total | R |
| 45–46 Users | `app_user` (the password is hashed with bcrypt in the API) | C R U |
| 47 Audit log | `audit_log`, written only by the `trg_audit_*` triggers | R |
| 48 Login | `SELECT` from `app_user`, then `UPDATE app_user SET last_login_at` | R U |

## How a write travels

1. The route checks the user's role, and the validator checks the format.
2. `withTransaction()` in `backend/src/config/database.ts` opens a transaction and runs `set_config('app.user_id', ...)`.
3. The service runs the statement or calls the procedure. Constraints and triggers accept or refuse it.
4. `fn_audit_changes()` reads `app.user_id` and records who changed what.
5. If the database refuses, everything rolls back and its message is shown on screen. `RAISE NOTICE` and `RAISE WARNING` messages appear as toasts.
