CREATE OR REPLACE VIEW v_order_payment_summary AS

WITH dress_totals AS (
    SELECT
        order_id,
        SUM(agreed_price) AS dress_total
    FROM dress
    WHERE dress_status <> 'cancelled'
    GROUP BY order_id
),

delivery_totals AS (
    SELECT
        order_id,
        SUM(delivery_charge) AS delivery_total
    FROM delivery
    WHERE delivery_status <> 'cancelled'
    GROUP BY order_id
),

payment_totals AS (
    SELECT
        order_id,
        SUM(amount) AS total_paid
    FROM payment
    GROUP BY order_id
),

order_totals AS (
    SELECT
        o.order_id,
        o.customer_id,
        c.full_name AS customer_name,
        o.order_date,
        o.order_status,

        COALESCE(dt.dress_total, 0) AS dress_total,

        COALESCE(dl.delivery_total, 0) AS delivery_total,

        COALESCE(dt.dress_total, 0)
        + COALESCE(dl.delivery_total, 0) AS order_total,

        COALESCE(pt.total_paid, 0) AS total_paid

    FROM customer_order o

    JOIN customer c
        ON o.customer_id = c.customer_id

    LEFT JOIN dress_totals dt
        ON o.order_id = dt.order_id

    LEFT JOIN delivery_totals dl
        ON o.order_id = dl.order_id

    LEFT JOIN payment_totals pt
        ON o.order_id = pt.order_id
)

SELECT
    *,
    order_total - total_paid AS outstanding_balance,

    CASE
        WHEN total_paid > order_total THEN 'overpaid'
        WHEN order_total = 0 THEN 'no_amount_due'
        WHEN total_paid = order_total THEN 'paid'
        WHEN total_paid = 0 THEN 'unpaid'
        ELSE 'partially_paid'
    END AS payment_status

FROM order_totals;


CREATE OR REPLACE VIEW v_inventory_stock AS

WITH stock_totals AS (
    SELECT
        material_id,

        SUM(
            CASE
                WHEN transaction_type IN (
                    'opening_stock',
                    'purchase',
                    'production_return',
                    'adjustment_in'
                )
                THEN quantity
                ELSE -quantity
            END
        ) AS available_stock

    FROM inventory_transaction
    GROUP BY material_id
),

inventory_summary AS (
    SELECT
        m.material_id,
        m.material_name,
        m.material_code,
        m.category,
        m.colour,
        m.unit_of_measure,
        m.reorder_level,
        m.is_active,

        COALESCE(st.available_stock, 0) AS available_stock

    FROM material m

    LEFT JOIN stock_totals st
        ON m.material_id = st.material_id
)

SELECT
    *,

    CASE
        WHEN available_stock < 0 THEN 'negative_stock'
        WHEN available_stock = 0 THEN 'out_of_stock'
        WHEN available_stock <= reorder_level THEN 'low_stock'
        ELSE 'in_stock'
    END AS stock_status,

    GREATEST(
        reorder_level - available_stock,
        0
    ) AS quantity_below_threshold

FROM inventory_summary;


CREATE OR REPLACE VIEW v_production_progress AS

WITH stage_summary AS (
    SELECT
        dress_id,

        COUNT(*) FILTER (
            WHERE stage_status <> 'cancelled'
            AND NOT (stage_status = 'failed' AND resolved_by_stage_id IS NOT NULL)
        ) AS total_stages,

        COUNT(*) FILTER (
            WHERE stage_status = 'completed'
        ) AS completed_stages,

        COUNT(*) FILTER (
            WHERE stage_status = 'pending'
        ) AS pending_stages,

        COUNT(*) FILTER (
            WHERE stage_status = 'in_progress'
        ) AS active_stages,

        COUNT(*) FILTER (
            WHERE stage_status = 'failed'
            AND resolved_by_stage_id IS NULL
        ) AS failed_stages,

        COUNT(*) FILTER (
            WHERE stage_status IN ('pending', 'in_progress')
            AND due_at < CURRENT_TIMESTAMP
        ) AS overdue_stages

    FROM dress_production_stage

    GROUP BY dress_id
)

SELECT
    d.dress_id,
    d.order_id,
    d.dress_name,
    d.dress_status,

    c.customer_id,
    c.full_name AS customer_name,

    w.full_name AS wearer_name,

    COALESCE(
        d.required_date,
        o.required_date
    ) AS required_date,

    COALESCE(s.total_stages, 0) AS total_stages,
    COALESCE(s.completed_stages, 0) AS completed_stages,
    COALESCE(s.pending_stages, 0) AS pending_stages,
    COALESCE(s.active_stages, 0) AS active_stages,
    COALESCE(s.failed_stages, 0) AS failed_stages,
    COALESCE(s.overdue_stages, 0) AS overdue_stages,

    COALESCE(
        ROUND(
            100.0 * s.completed_stages
            / NULLIF(s.total_stages, 0),
            2
        ),
        0
    ) AS progress_percentage,

    CASE
        WHEN d.dress_status = 'cancelled'
            THEN 'cancelled'

        WHEN d.dress_status = 'completed'
            THEN 'completed'

        WHEN COALESCE(d.required_date, o.required_date)
             < (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Karachi')::DATE
            THEN 'overdue'

        WHEN COALESCE(s.overdue_stages, 0) > 0
            THEN 'stage_delayed'

        WHEN COALESCE(s.failed_stages, 0) > 0
            THEN 'rework_required'

        WHEN COALESCE(s.total_stages, 0) = 0
            THEN 'not_scheduled'

        ELSE 'on_track'
    END AS production_health

FROM dress d

JOIN customer_order o
    ON d.order_id = o.order_id

JOIN customer c
    ON o.customer_id = c.customer_id

JOIN wearer w
    ON d.wearer_id = w.wearer_id

LEFT JOIN stage_summary s
    ON d.dress_id = s.dress_id;


CREATE OR REPLACE VIEW v_employee_work_summary AS

WITH assignment_summary AS (
    SELECT
        employee_id,

        COUNT(*) FILTER (
            WHERE assignment_status <> 'cancelled'
        ) AS total_assignments,

        COUNT(*) FILTER (
            WHERE assignment_status = 'assigned'
        ) AS pending_assignments,

        COUNT(*) FILTER (
            WHERE assignment_status = 'in_progress'
        ) AS active_assignments,

        COUNT(*) FILTER (
            WHERE assignment_status = 'completed'
        ) AS completed_assignments,

        COUNT(*) FILTER (
            WHERE assignment_status = 'cancelled'
        ) AS cancelled_assignments,

        SUM(agreed_piece_payment) FILTER (
            WHERE compensation_type = 'piece_rate'
            AND assignment_status = 'completed'
        ) AS total_piece_earnings

    FROM production_assignment

    GROUP BY employee_id
),

work_summary AS (
    SELECT
        pa.employee_id,

        COUNT(ws.session_id) AS total_work_sessions,

        COUNT(ws.session_id) FILTER (
            WHERE ws.ended_at IS NULL
        ) AS active_work_sessions,

        SUM(
            EXTRACT(
                EPOCH FROM (ws.ended_at - ws.started_at)
            ) / 3600
        ) FILTER (
            WHERE ws.ended_at IS NOT NULL
        ) AS total_work_hours

    FROM production_assignment pa

    JOIN employee_work_session ws
        ON pa.assignment_id = ws.assignment_id

    GROUP BY pa.employee_id
)

SELECT
    e.employee_id,
    e.full_name,
    e.job_title,
    e.compensation_type,
    e.is_active,

    COALESCE(a.total_assignments, 0)
        AS total_assignments,

    COALESCE(a.pending_assignments, 0)
        AS pending_assignments,

    COALESCE(a.active_assignments, 0)
        AS active_assignments,

    COALESCE(a.completed_assignments, 0)
        AS completed_assignments,

    COALESCE(a.cancelled_assignments, 0)
        AS cancelled_assignments,

    COALESCE(w.total_work_sessions, 0)
        AS total_work_sessions,

    COALESCE(w.active_work_sessions, 0)
        AS active_work_sessions,

    ROUND(
        COALESCE(w.total_work_hours, 0),
        2
    ) AS total_work_hours,

    COALESCE(a.total_piece_earnings, 0)
        AS total_piece_earnings,

    COALESCE(
        ROUND(
            100.0 * a.completed_assignments
            / NULLIF(a.total_assignments, 0),
            2
        ),
        0
    ) AS completion_percentage

FROM employee e

LEFT JOIN assignment_summary a
    ON e.employee_id = a.employee_id

LEFT JOIN work_summary w
    ON e.employee_id = w.employee_id;


CREATE OR REPLACE VIEW v_dress_material_cost AS

WITH material_costs AS (
    SELECT
        dress_id,

        COUNT(DISTINCT material_id)
            AS distinct_materials,

        SUM(quantity * unit_cost) FILTER (
            WHERE transaction_type = 'consumption'
        ) AS consumption_cost,

        SUM(quantity * unit_cost) FILTER (
            WHERE transaction_type = 'production_return'
        ) AS returned_material_cost,

        SUM(quantity * unit_cost) FILTER (
            WHERE transaction_type = 'wastage'
        ) AS wastage_cost,

        COUNT(*) FILTER (
            WHERE unit_cost IS NULL
        ) AS uncosted_transactions

    FROM inventory_transaction

    WHERE dress_id IS NOT NULL

    AND transaction_type IN (
        'consumption',
        'production_return',
        'wastage'
    )

    GROUP BY dress_id
)

SELECT
    d.dress_id,
    d.order_id,
    d.dress_name,
    d.dress_status,
    d.agreed_price,

    COALESCE(mc.distinct_materials, 0)
        AS distinct_materials,

    COALESCE(mc.consumption_cost, 0)
        AS consumption_cost,

    COALESCE(mc.returned_material_cost, 0)
        AS returned_material_cost,

    COALESCE(mc.wastage_cost, 0)
        AS wastage_cost,

    CASE
        WHEN COALESCE(mc.uncosted_transactions, 0) > 0
            THEN NULL

        ELSE
            COALESCE(mc.consumption_cost, 0)
            - COALESCE(mc.returned_material_cost, 0)
            + COALESCE(mc.wastage_cost, 0)

    END AS total_material_cost,

    COALESCE(mc.uncosted_transactions, 0)
        AS uncosted_transactions,

    CASE
        WHEN mc.dress_id IS NULL
            THEN 'not_recorded'

        WHEN mc.uncosted_transactions > 0
            THEN 'incomplete'

        ELSE 'recorded'

    END AS costing_status

FROM dress d

LEFT JOIN material_costs mc
    ON d.dress_id = mc.dress_id;


CREATE OR REPLACE VIEW v_dress_labour_cost AS

WITH assignment_summary AS (
    SELECT
        dps.dress_id,

        COUNT(DISTINCT pa.employee_id)
            AS employees_involved,

        COUNT(pa.assignment_id)
            AS total_assignments,

        SUM(pa.agreed_piece_payment) FILTER (
            WHERE pa.compensation_type = 'piece_rate'
            AND pa.assignment_status = 'completed'
        ) AS completed_piece_cost,

        SUM(pa.agreed_piece_payment) FILTER (
            WHERE pa.compensation_type = 'piece_rate'
            AND pa.assignment_status IN (
                'assigned',
                'in_progress'
            )
        ) AS pending_piece_cost

    FROM dress_production_stage dps

    JOIN production_assignment pa
        ON dps.dress_stage_id = pa.dress_stage_id

    WHERE pa.assignment_status <> 'cancelled'

    GROUP BY dps.dress_id
),

work_summary AS (
    SELECT
        dps.dress_id,

        SUM(
            EXTRACT(
                EPOCH FROM (ws.ended_at - ws.started_at)
            ) / 3600
        ) FILTER (
            WHERE pa.compensation_type = 'wage'
            AND ws.ended_at IS NOT NULL
        ) AS wage_labour_hours,

        SUM(
            EXTRACT(
                EPOCH FROM (ws.ended_at - ws.started_at)
            ) / 3600
        ) FILTER (
            WHERE pa.compensation_type = 'piece_rate'
            AND ws.ended_at IS NOT NULL
        ) AS piece_labour_hours,

        COUNT(*) FILTER (
            WHERE ws.ended_at IS NULL
        ) AS active_work_sessions

    FROM dress_production_stage dps

    JOIN production_assignment pa
        ON dps.dress_stage_id = pa.dress_stage_id

    JOIN employee_work_session ws
        ON pa.assignment_id = ws.assignment_id

    GROUP BY dps.dress_id
)

SELECT
    d.dress_id,
    d.order_id,
    d.dress_name,
    d.dress_status,

    COALESCE(a.employees_involved, 0)
        AS employees_involved,

    COALESCE(a.total_assignments, 0)
        AS total_assignments,

    ROUND(
        COALESCE(w.wage_labour_hours, 0),
        2
    ) AS wage_labour_hours,

    ROUND(
        COALESCE(w.piece_labour_hours, 0),
        2
    ) AS piece_labour_hours,

    ROUND(
        COALESCE(w.wage_labour_hours, 0)
        + COALESCE(w.piece_labour_hours, 0),
        2
    ) AS total_labour_hours,

    COALESCE(a.completed_piece_cost, 0)
        AS completed_piece_cost,

    COALESCE(a.pending_piece_cost, 0)
        AS pending_piece_cost,

    COALESCE(a.completed_piece_cost, 0)
    + COALESCE(a.pending_piece_cost, 0)
        AS committed_piece_cost,

    COALESCE(w.active_work_sessions, 0)
        AS active_work_sessions

FROM dress d

LEFT JOIN assignment_summary a
    ON d.dress_id = a.dress_id

LEFT JOIN work_summary w
    ON d.dress_id = w.dress_id;


CREATE OR REPLACE VIEW v_employee_attendance_summary AS

WITH attendance_details AS (
    SELECT
        ea.attendance_id,
        ea.employee_id,
        e.full_name,
        e.job_title,
        e.compensation_type,

        ea.attendance_date,
        ea.attendance_status,
        ea.check_in,
        ea.check_out,

        (
            ea.attendance_date + TIME '20:00:00'
        ) AT TIME ZONE 'Asia/Karachi'
            AS overtime_start,

        ea.notes

    FROM employee_attendance ea

    JOIN employee e
        ON ea.employee_id = e.employee_id
),

attendance_hours AS (
    SELECT
        *,

        CASE
            WHEN attendance_status <> 'present'
                THEN 0

            WHEN check_out IS NULL
                THEN NULL

            ELSE
                EXTRACT(
                    EPOCH FROM (check_out - check_in)
                ) / 3600

        END AS total_hours,

        CASE
            WHEN attendance_status <> 'present'
                THEN 0

            WHEN check_out IS NULL
                THEN NULL

            ELSE
                GREATEST(
                    EXTRACT(
                        EPOCH FROM (
                            check_out
                            - GREATEST(
                                check_in,
                                overtime_start
                            )
                        )
                    ) / 3600,
                    0
                )

        END AS overtime_hours

    FROM attendance_details
)

SELECT
    attendance_id,
    employee_id,
    full_name,
    job_title,
    compensation_type,

    attendance_date,
    attendance_status,
    check_in,
    check_out,

    ROUND(total_hours, 2) AS total_hours,

    ROUND(
        total_hours - overtime_hours,
        2
    ) AS regular_hours,

    ROUND(overtime_hours, 2) AS overtime_hours,

    CASE
        WHEN attendance_status = 'present'
             AND check_out IS NULL
            THEN 'incomplete'

        ELSE 'recorded'

    END AS record_status,

    notes

FROM attendance_hours;


CREATE OR REPLACE VIEW v_payroll_summary AS

SELECT
    ep.payroll_id,
    ep.employee_id,

    e.full_name AS employee_name,
    e.job_title,
    e.compensation_type,
    e.is_active AS employee_is_active,

    ep.period_start,
    ep.period_end,

    ep.period_end - ep.period_start + 1
        AS period_days,

    ep.regular_wages,
    ep.overtime_earnings,
    ep.piece_earnings,

    ep.regular_wages
    + ep.overtime_earnings
    + ep.piece_earnings
        AS gross_earnings,

    ep.deductions,
    ep.net_payable,

    ep.payroll_status,

    CASE
        WHEN ep.payroll_status = 'paid'
            THEN ep.net_payable
        ELSE 0
    END AS amount_paid,

    CASE
        WHEN ep.payroll_status = 'approved'
            THEN ep.net_payable
        ELSE 0
    END AS outstanding_amount,

    CASE
        WHEN ep.payroll_status = 'draft'
            THEN ep.net_payable
        ELSE 0
    END AS pending_approval_amount,

    ep.paid_at,
    ep.notes,
    ep.created_at

FROM employee_payroll ep

JOIN employee e
    ON ep.employee_id = e.employee_id;


CREATE OR REPLACE VIEW v_delivery_summary AS

WITH delivery_items_summary AS (
    SELECT
        di.delivery_id,

        COUNT(*) AS total_dresses,

        COUNT(*) FILTER (
            WHERE d.dress_status = 'completed'
        ) AS completed_dresses,

        COUNT(*) FILTER (
            WHERE d.dress_status IN (
                'pending',
                'in_production'
            )
        ) AS pending_dresses,

        COUNT(*) FILTER (
            WHERE d.dress_status = 'cancelled'
        ) AS cancelled_dresses

    FROM delivery_item di

    JOIN dress d
        ON di.dress_id = d.dress_id

    GROUP BY di.delivery_id
)

SELECT
    dl.delivery_id,
    dl.order_id,

    c.customer_id,
    c.full_name AS customer_name,

    dl.delivery_method,
    dl.recipient_name,
    dl.recipient_phone,
    dl.delivery_address,

    dl.courier_name,
    dl.tracking_number,

    dl.scheduled_date,
    dl.dispatched_at,
    dl.delivered_at,

    dl.delivery_status,

    COALESCE(ds.total_dresses, 0)
        AS total_dresses,

    COALESCE(ds.completed_dresses, 0)
        AS completed_dresses,

    COALESCE(ds.pending_dresses, 0)
        AS pending_dresses,

    COALESCE(ds.cancelled_dresses, 0)
        AS cancelled_dresses,

    CASE
        WHEN COALESCE(ds.total_dresses, 0) = 0
            THEN FALSE

        WHEN ds.completed_dresses = ds.total_dresses
            THEN TRUE

        ELSE FALSE
    END AS all_dresses_ready,

    dl.delivery_charge,
    dl.courier_cost,

    CASE
        WHEN dl.courier_cost IS NOT NULL
            THEN dl.delivery_charge - dl.courier_cost
        ELSE NULL
    END AS delivery_margin,

    CASE
        WHEN dl.delivery_status IN (
            'delivered',
            'cancelled',
            'failed'
        ) OR dl.scheduled_date IS NULL
            THEN 0

        ELSE GREATEST(
            (CURRENT_TIMESTAMP AT TIME ZONE
                'Asia/Karachi')::DATE
            - dl.scheduled_date,
            0
        )
    END AS days_overdue,

    CASE
        WHEN dl.delivery_status = 'cancelled'
            THEN 'cancelled'

        WHEN dl.delivery_status = 'delivered'
            THEN 'delivered'

        WHEN dl.delivery_status = 'failed'
            THEN 'failed'

        WHEN dl.scheduled_date <
            (CURRENT_TIMESTAMP AT TIME ZONE
                'Asia/Karachi')::DATE
            THEN 'overdue'

        WHEN dl.delivery_status = 'dispatched'
            THEN 'in_transit'

        WHEN dl.delivery_status = 'ready'
             AND dl.delivery_method = 'pickup'
            THEN 'ready_for_pickup'

        WHEN dl.delivery_status = 'ready'
            THEN 'ready_for_dispatch'

        WHEN COALESCE(ds.total_dresses, 0) = 0
            THEN 'no_items'

        WHEN ds.completed_dresses = ds.total_dresses
            THEN 'awaiting_preparation'

        ELSE 'awaiting_production'

    END AS delivery_health,

    dl.notes

FROM delivery dl

JOIN customer_order o
    ON dl.order_id = o.order_id

JOIN customer c
    ON o.customer_id = c.customer_id

LEFT JOIN delivery_items_summary ds
    ON dl.delivery_id = ds.delivery_id;


CREATE OR REPLACE VIEW v_studio_dashboard AS

WITH order_metrics AS (
    SELECT
        COUNT(*) AS total_orders,

        COUNT(*) FILTER (
            WHERE order_status = 'draft'
        ) AS draft_orders,

        COUNT(*) FILTER (
            WHERE order_status IN (
                'confirmed',
                'in_production'
            )
        ) AS active_orders,

        COUNT(*) FILTER (
            WHERE order_status = 'completed'
        ) AS completed_orders,

        COUNT(*) FILTER (
            WHERE order_status = 'cancelled'
        ) AS cancelled_orders,

        COALESCE(
            SUM(order_total) FILTER (
                WHERE order_status IN (
                    'confirmed',
                    'in_production',
                    'completed'
                )
            ), 0
        ) AS confirmed_order_value,

        COALESCE(
            SUM(total_paid), 0
        ) AS total_customer_payments,

        COALESCE(
            SUM(outstanding_balance) FILTER (
                WHERE outstanding_balance > 0
                AND order_status IN (
                    'confirmed',
                    'in_production',
                    'completed'
                )
            ), 0
        ) AS outstanding_customer_payments

    FROM v_order_payment_summary
),

production_metrics AS (
    SELECT
        COUNT(*) AS total_dresses,

        COUNT(*) FILTER (
            WHERE dress_status = 'in_production'
        ) AS dresses_in_production,

        COUNT(*) FILTER (
            WHERE dress_status = 'completed'
        ) AS completed_dresses,

        COUNT(*) FILTER (
            WHERE production_health IN (
                'overdue',
                'stage_delayed',
                'rework_required'
            )
        ) AS delayed_dresses,

        COUNT(*) FILTER (
            WHERE production_health = 'not_scheduled'
        ) AS unscheduled_dresses

    FROM v_production_progress
),

inventory_metrics AS (
    SELECT
        COUNT(*) AS active_materials,

        COUNT(*) FILTER (
            WHERE stock_status = 'low_stock'
        ) AS low_stock_materials,

        COUNT(*) FILTER (
            WHERE stock_status = 'out_of_stock'
        ) AS out_of_stock_materials,

        COUNT(*) FILTER (
            WHERE stock_status = 'negative_stock'
        ) AS negative_stock_materials

    FROM v_inventory_stock

    WHERE is_active = TRUE
),

employee_metrics AS (
    SELECT
        COUNT(*) AS active_employees,

        COUNT(*) FILTER (
            WHERE active_work_sessions > 0
        ) AS employees_currently_working,

        COALESCE(
            SUM(pending_assignments), 0
        ) AS pending_assignments,

        COALESCE(
            SUM(active_assignments), 0
        ) AS active_assignments

    FROM v_employee_work_summary

    WHERE is_active = TRUE
),

payroll_metrics AS (
    SELECT
        COALESCE(
            SUM(amount_paid), 0
        ) AS total_payroll_paid,

        COALESCE(
            SUM(outstanding_amount), 0
        ) AS outstanding_payroll,

        COALESCE(
            SUM(pending_approval_amount), 0
        ) AS payroll_pending_approval

    FROM v_payroll_summary
),

delivery_metrics AS (
    SELECT
        COUNT(*) FILTER (
            WHERE delivery_status = 'ready'
            AND delivery_method = 'pickup'
        ) AS ready_for_pickup,

        COUNT(*) FILTER (
            WHERE delivery_status = 'ready'
            AND delivery_method <> 'pickup'
        ) AS ready_for_dispatch,

        COUNT(*) FILTER (
            WHERE delivery_status = 'dispatched'
        ) AS deliveries_in_transit,

        COUNT(*) FILTER (
            WHERE days_overdue > 0
        ) AS overdue_deliveries,

        COUNT(*) FILTER (
            WHERE delivery_status = 'delivered'
        ) AS completed_deliveries

    FROM v_delivery_summary
)

SELECT
    om.*,
    pm.*,
    im.*,
    em.*,
    prm.*,
    dm.*,

    CURRENT_TIMESTAMP AS generated_at

FROM order_metrics om

CROSS JOIN production_metrics pm
CROSS JOIN inventory_metrics im
CROSS JOIN employee_metrics em
CROSS JOIN payroll_metrics prm
CROSS JOIN delivery_metrics dm;