-- =====================================================
-- FASHION STUDIO WORKFLOW MANAGEMENT SYSTEM
-- CS 341 Database Systems, Fall 2026
-- Ayaan Arif Nadeem (30546), Umama Muhammad (30599)
--
-- Complete database in one script, for PostgreSQL 16 or newer.
-- Create an EMPTY database, connect to it, then run this file once.
--
--   pgAdmin: open the database's Query Tool, open this file, press F5.
--   psql:    psql -U postgres -d fashion_studio_dev -f fashion_studio.sql
--
-- It joins the other files in this folder, in this order:
--   1 schema, 2 views, 3 functions, 4 procedures, 5 triggers,
--   6 seed (initial data), 7 demo_data (sample data), and demo logins.
-- =====================================================


-- #####################################################
-- PART 1: schema.sql
-- #####################################################

-- =====================================================
-- FASHION STUDIO WORKFLOW MANAGEMENT SYSTEM
-- PostgreSQL Database Schema
-- =====================================================


-- =====================================================
-- MODULE 1: CUSTOMERS AND MEASUREMENTS
-- =====================================================

CREATE TABLE customer (
    customer_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(255),
    address TEXT
);


CREATE TABLE wearer (
    wearer_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    notes TEXT
);


CREATE TABLE measurement (
    measurement_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    wearer_id INTEGER NOT NULL,
    measurement_date DATE NOT NULL DEFAULT CURRENT_DATE,

    chest NUMERIC(6,2),
    waist NUMERIC(6,2),
    hip NUMERIC(6,2),
    shoulder NUMERIC(6,2),
    sleeve_length NUMERIC(6,2),
    shirt_length NUMERIC(6,2),
    notes TEXT,

    CONSTRAINT fk_measurement_wearer
        FOREIGN KEY (wearer_id)
        REFERENCES wearer(wearer_id),

    CONSTRAINT uq_measurement_wearer
        UNIQUE (measurement_id, wearer_id),

    CONSTRAINT chk_measurement_positive
        CHECK (
            (chest IS NULL OR chest > 0) AND
            (waist IS NULL OR waist > 0) AND
            (hip IS NULL OR hip > 0) AND
            (shoulder IS NULL OR shoulder > 0) AND
            (sleeve_length IS NULL OR sleeve_length > 0) AND
            (shirt_length IS NULL OR shirt_length > 0)
        )
);

-- =====================================================
-- MODULE 2: COLLECTIONS, ARTICLES AND SIZE CHARTS
-- =====================================================

CREATE TABLE collection (
    collection_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    collection_name VARCHAR(150) NOT NULL UNIQUE,
    launch_date DATE,
    description TEXT
);


CREATE TABLE size_chart (
    size_chart_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    chart_name VARCHAR(150) NOT NULL UNIQUE,
    is_standard BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- Only one chart can be designated as standard.
CREATE UNIQUE INDEX uq_single_standard_chart
ON size_chart (is_standard)
WHERE is_standard = TRUE;


CREATE TABLE article (
    article_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    collection_id INTEGER NOT NULL,
    size_chart_id INTEGER NOT NULL,
    article_name VARCHAR(150) NOT NULL,
    sku VARCHAR(50) NOT NULL UNIQUE,
    description TEXT,
    base_price NUMERIC(12,2),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT fk_article_collection
        FOREIGN KEY (collection_id)
        REFERENCES collection(collection_id),

    CONSTRAINT fk_article_size_chart
        FOREIGN KEY (size_chart_id)
        REFERENCES size_chart(size_chart_id),

    CONSTRAINT chk_article_price
        CHECK (base_price IS NULL OR base_price >= 0),

    CONSTRAINT uq_collection_article_name
        UNIQUE (collection_id, article_name)
);


CREATE TABLE size_chart_size (
    size_chart_size_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    size_chart_id INTEGER NOT NULL,
    size_label VARCHAR(50) NOT NULL,
    measurements JSONB NOT NULL DEFAULT '{}'::jsonb,

    CONSTRAINT fk_size_chart_size_chart
        FOREIGN KEY (size_chart_id)
        REFERENCES size_chart(size_chart_id),

    CONSTRAINT uq_chart_size_label
        UNIQUE (size_chart_id, size_label),

    CONSTRAINT chk_measurement_object
        CHECK (jsonb_typeof(measurements) = 'object')
);


-- =====================================================
-- MODULE 3: CUSTOMER ORDERS
-- =====================================================

CREATE TABLE customer_order (
    order_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id INTEGER NOT NULL,
    order_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    order_status VARCHAR(30) NOT NULL DEFAULT 'draft',
    required_date DATE,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_order_customer
        FOREIGN KEY (customer_id)
        REFERENCES customer(customer_id),

    CONSTRAINT chk_order_status
        CHECK (
            order_status IN (
                'draft',
                'confirmed',
                'in_production',
                'completed',
                'cancelled'
            )
        )
);


CREATE TABLE dress (
    dress_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id INTEGER NOT NULL,
    wearer_id INTEGER NOT NULL,

    article_id INTEGER,
    size_chart_size_id INTEGER,
    measurement_id INTEGER,

    dress_name VARCHAR(150) NOT NULL,
    sizing_type VARCHAR(20) NOT NULL,

    agreed_price NUMERIC(12,2) NOT NULL,
    required_date DATE,
    design_notes TEXT,

    dress_status VARCHAR(30) NOT NULL DEFAULT 'pending',

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_dress_order
        FOREIGN KEY (order_id)
        REFERENCES customer_order(order_id),

    CONSTRAINT fk_dress_wearer
        FOREIGN KEY (wearer_id)
        REFERENCES wearer(wearer_id),

    CONSTRAINT fk_dress_article
        FOREIGN KEY (article_id)
        REFERENCES article(article_id),

    CONSTRAINT fk_dress_chart_size
        FOREIGN KEY (size_chart_size_id)
        REFERENCES size_chart_size(size_chart_size_id),

    CONSTRAINT fk_dress_measurement
        FOREIGN KEY (measurement_id, wearer_id)
        REFERENCES measurement(measurement_id, wearer_id),

    CONSTRAINT chk_dress_price
        CHECK (agreed_price >= 0),

    CONSTRAINT chk_dress_sizing_type
        CHECK (sizing_type IN ('standard', 'custom')),

    CONSTRAINT chk_dress_standard_size
        CHECK (
            sizing_type <> 'standard'
            OR size_chart_size_id IS NOT NULL
        ),

    CONSTRAINT chk_dress_status
        CHECK (
            dress_status IN (
                'pending',
                'in_production',
                'completed',
                'cancelled'
            )
        ),

    CONSTRAINT uq_dress_order
        UNIQUE (dress_id, order_id)
);

CREATE TABLE dress_measurement (
    dress_id INTEGER PRIMARY KEY,

    size_label VARCHAR(50),
    source_chart_name VARCHAR(150),

    measurements JSONB NOT NULL,
    notes TEXT,

    recorded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_dress_measurement_dress
        FOREIGN KEY (dress_id)
        REFERENCES dress(dress_id),

    CONSTRAINT chk_dress_measurement_object
        CHECK (jsonb_typeof(measurements) = 'object'),

    CONSTRAINT chk_dress_measurement_not_empty
        CHECK (measurements <> '{}'::jsonb)
);

CREATE TABLE payment (
    payment_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id INTEGER NOT NULL,

    amount NUMERIC(12,2) NOT NULL,

    payment_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    payment_method VARCHAR(30) NOT NULL,

    transaction_reference VARCHAR(150),
    notes TEXT,

    CONSTRAINT fk_payment_order
        FOREIGN KEY (order_id)
        REFERENCES customer_order(order_id),

    CONSTRAINT chk_payment_amount
        CHECK (amount > 0),

    CONSTRAINT chk_payment_method
        CHECK (
            payment_method IN (
                'cash',
                'bank_transfer',
                'card',
                'other'
            )
        )
);

CREATE TABLE production_stage (
    stage_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    stage_name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,

    display_order INTEGER NOT NULL,

    expected_duration_hours NUMERIC(8,2),

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    CONSTRAINT chk_stage_display_order
        CHECK (display_order > 0),

    CONSTRAINT chk_stage_duration
        CHECK (
            expected_duration_hours IS NULL
            OR expected_duration_hours > 0
        )
);

CREATE TABLE dress_production_stage (
    dress_stage_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    dress_id INTEGER NOT NULL,
    stage_id INTEGER NOT NULL,

    stage_status VARCHAR(20) NOT NULL DEFAULT 'pending',

    scheduled_start TIMESTAMPTZ,
    due_at TIMESTAMPTZ,

    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    resolved_by_stage_id INTEGER
        REFERENCES dress_production_stage(dress_stage_id),

    CONSTRAINT fk_dress_stage_dress
        FOREIGN KEY (dress_id)
        REFERENCES dress(dress_id),

    CONSTRAINT fk_dress_stage_stage
        FOREIGN KEY (stage_id)
        REFERENCES production_stage(stage_id),

    CONSTRAINT chk_dress_stage_status
        CHECK (
            stage_status IN (
                'pending',
                'in_progress',
                'completed',
                'failed',
                'cancelled'
            )
        ),

    CONSTRAINT chk_stage_schedule
        CHECK (
            due_at >= scheduled_start
        ),

    CONSTRAINT chk_stage_actual_times
        CHECK (
            completed_at IS NULL
            OR (
                started_at IS NOT NULL
                AND completed_at >= started_at
            )
        ),

    CONSTRAINT chk_stage_resolution_status
        CHECK (
            resolved_by_stage_id IS NULL
            OR stage_status = 'failed'
        ),

    CONSTRAINT chk_stage_no_self_resolution
        CHECK (
            resolved_by_stage_id IS NULL
            OR resolved_by_stage_id <> dress_stage_id
        )
);

CREATE TABLE employee (
    employee_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    full_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    address TEXT,

    job_title VARCHAR(100) NOT NULL,

    compensation_type VARCHAR(20) NOT NULL,

    hire_date DATE NOT NULL DEFAULT CURRENT_DATE,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_employee_compensation_type
        CHECK (
            compensation_type IN (
                'wage',
                'piece_rate'
            )
        )
);

CREATE TABLE employee_compensation (
    compensation_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    employee_id INTEGER NOT NULL,

    weekly_wage NUMERIC(12,2) NOT NULL,
    overtime_hourly_rate NUMERIC(10,2) NOT NULL DEFAULT 0,

    effective_from DATE NOT NULL DEFAULT CURRENT_DATE,
    effective_to DATE,

    notes TEXT,

    CONSTRAINT fk_compensation_employee
        FOREIGN KEY (employee_id)
        REFERENCES employee(employee_id),

    CONSTRAINT chk_weekly_wage
        CHECK (weekly_wage > 0),

    CONSTRAINT chk_overtime_rate
        CHECK (overtime_hourly_rate >= 0),

    CONSTRAINT chk_compensation_dates
        CHECK (
            effective_to IS NULL
            OR effective_to >= effective_from
        ),

    CONSTRAINT uq_employee_compensation_start
        UNIQUE (employee_id, effective_from)
);

CREATE UNIQUE INDEX uq_employee_open_compensation
ON employee_compensation (employee_id)
WHERE effective_to IS NULL;

CREATE TABLE employee_attendance (
    attendance_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    employee_id INTEGER NOT NULL,

    attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,

    check_in TIMESTAMPTZ,
    check_out TIMESTAMPTZ,

    attendance_status VARCHAR(20) NOT NULL DEFAULT 'present',

    notes TEXT,

    CONSTRAINT fk_attendance_employee
        FOREIGN KEY (employee_id)
        REFERENCES employee(employee_id),

    CONSTRAINT uq_employee_daily_attendance
        UNIQUE (employee_id, attendance_date),

    CONSTRAINT chk_attendance_status
        CHECK (
            attendance_status IN (
                'present',
                'absent',
                'leave',
                'holiday'
            )
        ),

    CONSTRAINT chk_attendance_times
        CHECK (
            check_out IS NULL
            OR (
                check_in IS NOT NULL
                AND check_out > check_in
            )
        ),

    CONSTRAINT chk_attendance_presence
        CHECK (
            (
                attendance_status = 'present'
                AND check_in IS NOT NULL
            )
            OR
            (
                attendance_status <> 'present'
                AND check_in IS NULL
                AND check_out IS NULL
            )
        )
);

CREATE TABLE production_assignment (
    assignment_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    dress_stage_id INTEGER NOT NULL,
    employee_id INTEGER NOT NULL,

    compensation_type VARCHAR(20) NOT NULL,
    agreed_piece_payment NUMERIC(12,2),

    assignment_status VARCHAR(20) NOT NULL DEFAULT 'assigned',

    assigned_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ,

    notes TEXT,

    CONSTRAINT fk_assignment_dress_stage
        FOREIGN KEY (dress_stage_id)
        REFERENCES dress_production_stage(dress_stage_id),

    CONSTRAINT fk_assignment_employee
        FOREIGN KEY (employee_id)
        REFERENCES employee(employee_id),

    CONSTRAINT uq_employee_stage_assignment
        UNIQUE (dress_stage_id, employee_id),

    CONSTRAINT chk_assignment_compensation
        CHECK (
            (
                compensation_type = 'wage'
                AND agreed_piece_payment IS NULL
            )
            OR
            (
                compensation_type = 'piece_rate'
                AND agreed_piece_payment IS NOT NULL
                AND agreed_piece_payment > 0
            )
        ),

    CONSTRAINT chk_assignment_status
        CHECK (
            assignment_status IN (
                'assigned',
                'in_progress',
                'completed',
                'cancelled'
            )
        ),

    CONSTRAINT chk_assignment_completion
        CHECK (
            (
                assignment_status = 'completed'
                AND completed_at IS NOT NULL
                AND completed_at >= assigned_at
            )
            OR
            (
                assignment_status <> 'completed'
                AND completed_at IS NULL
            )
        )
);

CREATE TABLE employee_work_session (
    session_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    assignment_id INTEGER NOT NULL,

    started_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ended_at TIMESTAMPTZ,

    notes TEXT,

    CONSTRAINT fk_work_session_assignment
        FOREIGN KEY (assignment_id)
        REFERENCES production_assignment(assignment_id),

    CONSTRAINT chk_work_session_times
        CHECK (
            ended_at IS NULL
            OR ended_at > started_at
        )
);

CREATE UNIQUE INDEX uq_assignment_open_session
ON employee_work_session (assignment_id)
WHERE ended_at IS NULL;

CREATE TABLE employee_payroll (
    payroll_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    employee_id INTEGER NOT NULL,

    period_start DATE NOT NULL,
    period_end DATE NOT NULL,

    regular_wages NUMERIC(12,2) NOT NULL DEFAULT 0,
    overtime_earnings NUMERIC(12,2) NOT NULL DEFAULT 0,
    piece_earnings NUMERIC(12,2) NOT NULL DEFAULT 0,
    deductions NUMERIC(12,2) NOT NULL DEFAULT 0,

    net_payable NUMERIC(12,2)
        GENERATED ALWAYS AS (
            regular_wages
            + overtime_earnings
            + piece_earnings
            - deductions
        ) STORED,

    payroll_status VARCHAR(20) NOT NULL DEFAULT 'draft',

    paid_at TIMESTAMPTZ,

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_payroll_employee
        FOREIGN KEY (employee_id)
        REFERENCES employee(employee_id),

    CONSTRAINT chk_payroll_period
        CHECK (period_end >= period_start),

    CONSTRAINT chk_payroll_amounts
        CHECK (
            regular_wages >= 0
            AND overtime_earnings >= 0
            AND piece_earnings >= 0
            AND deductions >= 0
            AND net_payable >= 0
        ),

    CONSTRAINT chk_payroll_status
        CHECK (
            payroll_status IN (
                'draft',
                'approved',
                'paid',
                'cancelled'
            )
        ),

    CONSTRAINT chk_payroll_payment
        CHECK (
            (
                payroll_status = 'paid'
                AND paid_at IS NOT NULL
            )
            OR
            (
                payroll_status <> 'paid'
                AND paid_at IS NULL
            )
        )
);

CREATE UNIQUE INDEX uq_employee_payroll_active_period

ON employee_payroll (
    employee_id,
    period_start,
    period_end
)

WHERE payroll_status <> 'cancelled';


CREATE TABLE material (
    material_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    material_name VARCHAR(150) NOT NULL,
    material_code VARCHAR(50) NOT NULL UNIQUE,

    category VARCHAR(100) NOT NULL,
    colour VARCHAR(100),

    unit_of_measure VARCHAR(30) NOT NULL,

    reorder_level NUMERIC(12,3) NOT NULL DEFAULT 0,

    description TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_material_reorder_level
        CHECK (reorder_level >= 0)
);

CREATE TABLE supplier (
    supplier_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    supplier_name VARCHAR(150) NOT NULL,

    contact_person VARCHAR(100),
    phone VARCHAR(20),
    email VARCHAR(255),
    address TEXT,

    notes TEXT,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE inventory_transaction (
    transaction_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    material_id INTEGER NOT NULL,
    supplier_id INTEGER,
    dress_id INTEGER,

    transaction_type VARCHAR(30) NOT NULL,

    quantity NUMERIC(12,3) NOT NULL,
    unit_cost NUMERIC(12,2),

    transaction_date TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    reference_number VARCHAR(150),
    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_inventory_material
        FOREIGN KEY (material_id)
        REFERENCES material(material_id),

    CONSTRAINT fk_inventory_supplier
        FOREIGN KEY (supplier_id)
        REFERENCES supplier(supplier_id),

    CONSTRAINT fk_inventory_dress
        FOREIGN KEY (dress_id)
        REFERENCES dress(dress_id),

    CONSTRAINT chk_inventory_transaction_type
        CHECK (
            transaction_type IN (
                'opening_stock',
                'purchase',
                'consumption',
                'production_return',
                'supplier_return',
                'wastage',
                'adjustment_in',
                'adjustment_out'
            )
        ),

    CONSTRAINT chk_inventory_quantity
        CHECK (quantity > 0),

    CONSTRAINT chk_inventory_unit_cost
        CHECK (unit_cost >= 0),

    CONSTRAINT chk_inventory_supplier
        CHECK (
            (
                transaction_type IN (
                    'purchase',
                    'supplier_return'
                )
                AND supplier_id IS NOT NULL
            )
            OR
            (
                transaction_type NOT IN (
                    'purchase',
                    'supplier_return'
                )
                AND supplier_id IS NULL
            )
        ),

    CONSTRAINT chk_inventory_dress
        CHECK (
            (
                transaction_type IN (
                    'consumption',
                    'production_return'
                )
                AND dress_id IS NOT NULL
            )
            OR
            (
                transaction_type = 'wastage'
            )
            OR
            (
                transaction_type NOT IN (
                    'consumption',
                    'production_return',
                    'wastage'
                )
                AND dress_id IS NULL
            )
        ),

    CONSTRAINT chk_inventory_purchase_cost
        CHECK (
            transaction_type <> 'purchase'
            OR unit_cost IS NOT NULL
        )
);

CREATE TABLE delivery (
    delivery_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    order_id INTEGER NOT NULL,

    delivery_method VARCHAR(20) NOT NULL,

    recipient_name VARCHAR(100) NOT NULL,
    recipient_phone VARCHAR(20),
    delivery_address TEXT,

    courier_name VARCHAR(100),
    tracking_number VARCHAR(150),

    delivery_charge NUMERIC(12,2) NOT NULL DEFAULT 0,
    courier_cost NUMERIC(12,2),

    scheduled_date DATE,

    dispatched_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,

    delivery_status VARCHAR(30) NOT NULL DEFAULT 'pending',

    notes TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_delivery_order
        FOREIGN KEY (order_id)
        REFERENCES customer_order(order_id),

    CONSTRAINT chk_delivery_method
        CHECK (
            delivery_method IN (
                'pickup',
                'domestic',
                'international'
            )
        ),

    CONSTRAINT chk_delivery_costs
        CHECK (
            delivery_charge >= 0
            AND (courier_cost IS NULL OR courier_cost >= 0)
        ),

    CONSTRAINT chk_delivery_status
        CHECK (
            delivery_status IN (
                'pending',
                'ready',
                'dispatched',
                'delivered',
                'failed',
                'cancelled'
            )
        ),

    CONSTRAINT chk_delivery_address
        CHECK (
            delivery_method = 'pickup'
            OR delivery_address IS NOT NULL
        ),

    CONSTRAINT chk_pickup_details
        CHECK (
            delivery_method <> 'pickup'
            OR (
                courier_name IS NULL
                AND tracking_number IS NULL
                AND dispatched_at IS NULL
                AND delivery_status <> 'dispatched'
            )
        ),

    CONSTRAINT chk_delivery_timestamps
        CHECK (
            delivered_at IS NULL
            OR dispatched_at IS NULL
            OR delivered_at >= dispatched_at
        ),

    CONSTRAINT chk_delivery_completion
        CHECK (
            (delivery_status = 'delivered')
            = (delivered_at IS NOT NULL)
        ),

    CONSTRAINT uq_delivery_order
        UNIQUE (delivery_id, order_id)
);

CREATE TABLE delivery_item (
    delivery_id INTEGER NOT NULL,
    dress_id INTEGER NOT NULL,
    order_id INTEGER NOT NULL,

    CONSTRAINT pk_delivery_item
        PRIMARY KEY (delivery_id, dress_id),

    CONSTRAINT fk_delivery_item_delivery
        FOREIGN KEY (delivery_id, order_id)
        REFERENCES delivery(delivery_id, order_id),

    CONSTRAINT fk_delivery_item_dress
        FOREIGN KEY (dress_id, order_id)
        REFERENCES dress(dress_id, order_id)
);

CREATE TABLE app_user (
    user_id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    employee_id INTEGER UNIQUE,

    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash TEXT NOT NULL,

    role VARCHAR(30) NOT NULL,

    is_active BOOLEAN NOT NULL DEFAULT TRUE,

    last_login_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_app_user_employee
        FOREIGN KEY (employee_id)
        REFERENCES employee(employee_id),

    CONSTRAINT chk_app_user_role
        CHECK (
            role IN (
                'admin',
                'manager',
                'sales',
                'production',
                'inventory',
                'accounts'
            )
        )
);

CREATE UNIQUE INDEX uq_app_user_email
ON app_user (LOWER(email));

CREATE TABLE audit_log (
    audit_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INTEGER,

    table_name VARCHAR(100) NOT NULL,
    record_id JSONB NOT NULL,

    action VARCHAR(10) NOT NULL,

    old_data JSONB,
    new_data JSONB,

    changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id)
        REFERENCES app_user(user_id),

    CONSTRAINT chk_audit_action
        CHECK (
            action IN ('INSERT', 'UPDATE', 'DELETE')
        ),

    CONSTRAINT chk_audit_record_id
        CHECK (
            jsonb_typeof(record_id) = 'object'
            AND record_id <> '{}'::JSONB
        ),

    CONSTRAINT chk_audit_data
        CHECK (
            (
                action = 'INSERT'
                AND old_data IS NULL
                AND new_data IS NOT NULL
            )
            OR
            (
                action = 'UPDATE'
                AND old_data IS NOT NULL
                AND new_data IS NOT NULL
            )
            OR
            (
                action = 'DELETE'
                AND old_data IS NOT NULL
                AND new_data IS NULL
            )
        )
);

-- #####################################################
-- PART 2: views.sql
-- #####################################################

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

-- #####################################################
-- PART 3: functions.sql
-- #####################################################

CREATE OR REPLACE FUNCTION fn_calculate_weekly_payroll(
    p_employee_id INTEGER,
    p_period_start DATE,
    p_period_end DATE
)

RETURNS TABLE (
    employee_id INTEGER,
    compensation_type VARCHAR,
    regular_wages NUMERIC,
    overtime_hours NUMERIC,
    overtime_earnings NUMERIC,
    piece_earnings NUMERIC,
    gross_earnings NUMERIC
)

LANGUAGE plpgsql

AS $$
DECLARE
    v_compensation_type VARCHAR(20);

    v_weekly_wage NUMERIC := 0;
    v_overtime_rate NUMERIC := 0;
    v_overtime_hours NUMERIC := 0;
    v_overtime_earnings NUMERIC := 0;
    v_piece_earnings NUMERIC := 0;

BEGIN

    -- Validate the payroll period

    IF p_period_start IS NULL
       OR p_period_end IS NULL
       OR p_period_end - p_period_start <> 6 THEN

        RAISE EXCEPTION
            'Payroll period must contain exactly 7 days';

    END IF;


    -- Retrieve employee compensation type

    SELECT e.compensation_type
    INTO v_compensation_type
    FROM employee e
    WHERE e.employee_id = p_employee_id;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Employee % does not exist',
            p_employee_id;

    END IF;


    -- Wage-based compensation

    IF v_compensation_type = 'wage' THEN

        SELECT
            ec.weekly_wage,
            ec.overtime_hourly_rate

        INTO
            v_weekly_wage,
            v_overtime_rate

        FROM employee_compensation ec

        WHERE ec.employee_id = p_employee_id

        AND ec.effective_from <= p_period_start

        AND (
            ec.effective_to IS NULL
            OR ec.effective_to >= p_period_end
        );

        IF NOT FOUND THEN

            RAISE EXCEPTION
                'No compensation record covers the payroll period';

        END IF;


        -- Prevent calculation with incomplete attendance

        IF EXISTS (
            SELECT 1
            FROM v_employee_attendance_summary a

            WHERE a.employee_id = p_employee_id

            AND a.attendance_date BETWEEN
                p_period_start AND p_period_end

            AND a.record_status = 'incomplete'
        ) THEN

            RAISE EXCEPTION
                'Employee has incomplete attendance records';

        END IF;


        -- Calculate overtime hours

        SELECT COALESCE(
            SUM(
                GREATEST(
                    EXTRACT(
                        EPOCH FROM (
                            ea.check_out - GREATEST(
                                ea.check_in,
                                (
                                    ea.attendance_date
                                    + TIME '20:00:00'
                                ) AT TIME ZONE 'Asia/Karachi'
                            )
                        )
                    ) / 3600,
                    0
                )
            ), 0
        )

        INTO v_overtime_hours

        FROM employee_attendance ea

        WHERE ea.employee_id = p_employee_id

        AND ea.attendance_date BETWEEN
            p_period_start AND p_period_end

        AND ea.attendance_status = 'present'

        AND ea.check_out IS NOT NULL;


        v_overtime_earnings :=
            ROUND(
                v_overtime_hours * v_overtime_rate,
                2
            );

    END IF;


    -- Calculate completed piece-rate earnings

    SELECT COALESCE(
        SUM(pa.agreed_piece_payment), 0
    )

    INTO v_piece_earnings

    FROM production_assignment pa

    WHERE pa.employee_id = p_employee_id

    AND pa.compensation_type = 'piece_rate'

    AND pa.assignment_status = 'completed'

    AND (
        pa.completed_at AT TIME ZONE 'Asia/Karachi'
    )::DATE BETWEEN p_period_start AND p_period_end;


    -- Return calculated payroll

    RETURN QUERY

    SELECT
        p_employee_id,
        v_compensation_type,
        v_weekly_wage,
        ROUND(v_overtime_hours, 2),
        v_overtime_earnings,
        v_piece_earnings,

        v_weekly_wage
        + v_overtime_earnings
        + v_piece_earnings;

END;
$$;



-- #####################################################
-- PART 4: procedures.sql
-- #####################################################

CREATE OR REPLACE PROCEDURE sp_generate_weekly_payroll(
    p_employee_id INTEGER,
    p_period_start DATE,
    p_period_end DATE,
    p_deductions NUMERIC DEFAULT 0,
    p_notes TEXT DEFAULT NULL
)

LANGUAGE plpgsql

AS $$
DECLARE
    v_payroll RECORD;
    v_payroll_id INTEGER;

BEGIN

    -- Validate deductions

    IF p_deductions IS NULL OR p_deductions < 0 THEN

        RAISE EXCEPTION
            'Deductions must be non-negative';

    END IF;


    -- Validate payroll period

    IF p_period_start IS NULL
       OR p_period_end IS NULL
       OR p_period_end - p_period_start <> 6 THEN

        RAISE EXCEPTION
            'Payroll period must contain exactly 7 days';

    END IF;


    -- Prevent generation before the period ends

    IF p_period_end >=
        (CURRENT_TIMESTAMP AT TIME ZONE
            'Asia/Karachi')::DATE THEN

        RAISE EXCEPTION
            'Payroll period has not ended yet';

    END IF;


    -- Lock the employee record

    PERFORM 1
    FROM employee
    WHERE employee_id = p_employee_id
    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Employee % does not exist',
            p_employee_id;

    END IF;


    -- Prevent overlapping payroll periods

    IF EXISTS (
        SELECT 1
        FROM employee_payroll ep

        WHERE ep.employee_id = p_employee_id

        AND ep.payroll_status <> 'cancelled'

        AND ep.period_start <= p_period_end

        AND ep.period_end >= p_period_start
    ) THEN

        RAISE EXCEPTION
            'An overlapping payroll record already exists';

    END IF;


    -- Calculate weekly earnings

    SELECT *
    INTO v_payroll

    FROM fn_calculate_weekly_payroll(
        p_employee_id,
        p_period_start,
        p_period_end
    );


    -- Validate deductions against gross earnings

    IF p_deductions > v_payroll.gross_earnings THEN

        RAISE EXCEPTION
            'Deductions cannot exceed gross earnings';

    END IF;


    -- Create payroll record

    INSERT INTO employee_payroll (
        employee_id,
        period_start,
        period_end,
        regular_wages,
        overtime_earnings,
        piece_earnings,
        deductions,
        payroll_status,
        notes
    )

    VALUES (
        p_employee_id,
        p_period_start,
        p_period_end,
        v_payroll.regular_wages,
        v_payroll.overtime_earnings,
        v_payroll.piece_earnings,
        p_deductions,
        'draft',
        p_notes
    )

    RETURNING payroll_id INTO v_payroll_id;


    RAISE NOTICE
        'Payroll % generated successfully for employee %',
        v_payroll_id,
        p_employee_id;

END;
$$;


CREATE OR REPLACE PROCEDURE sp_generate_all_weekly_payroll(
    p_period_start DATE,
    p_period_end DATE
)

LANGUAGE plpgsql

AS $$
DECLARE

    employee_cursor CURSOR FOR
        SELECT e.employee_id, e.full_name
        FROM employee e
        WHERE e.is_active = TRUE
        AND e.hire_date <= p_period_start
        ORDER BY e.employee_id;

    v_employee RECORD;

    v_generated INTEGER := 0;
    v_skipped INTEGER := 0;
    v_failed INTEGER := 0;

BEGIN

    -- Validate the payroll period

    IF p_period_start IS NULL
       OR p_period_end IS NULL
       OR p_period_end - p_period_start <> 6 THEN

        RAISE EXCEPTION
            'Payroll period must contain exactly 7 days';

    END IF;


    IF p_period_end >=
        (CURRENT_TIMESTAMP AT TIME ZONE
            'Asia/Karachi')::DATE THEN

        RAISE EXCEPTION
            'Payroll period has not ended yet';

    END IF;


    -- Open employee cursor

    OPEN employee_cursor;


    LOOP

        FETCH employee_cursor INTO v_employee;

        EXIT WHEN NOT FOUND;


        -- Process each employee independently

        BEGIN

            IF EXISTS (
                SELECT 1
                FROM employee_payroll ep

                WHERE ep.employee_id =
                    v_employee.employee_id

                AND ep.period_start = p_period_start
                AND ep.period_end = p_period_end
                AND ep.payroll_status <> 'cancelled'
            ) THEN

                v_skipped := v_skipped + 1;

                RAISE NOTICE
                    'Skipped employee %: payroll already exists',
                    v_employee.full_name;

            ELSE

                CALL sp_generate_weekly_payroll(
                    v_employee.employee_id,
                    p_period_start,
                    p_period_end
                );

                v_generated := v_generated + 1;

            END IF;


        EXCEPTION

            WHEN OTHERS THEN

                v_failed := v_failed + 1;

                RAISE WARNING
                    'Payroll failed for employee %: %',
                    v_employee.full_name,
                    SQLERRM;

        END;

    END LOOP;


    CLOSE employee_cursor;


    -- Display batch summary

    RAISE NOTICE
        'Payroll generation complete';

    RAISE NOTICE
        'Generated: %, Skipped: %, Failed: %',
        v_generated,
        v_skipped,
        v_failed;

END;
$$;


CREATE OR REPLACE PROCEDURE sp_confirm_order(
    p_order_id INTEGER
)

LANGUAGE plpgsql

AS $$
DECLARE

    v_order_status VARCHAR(30);

    v_dress RECORD;

    v_size_label VARCHAR(50);
    v_chart_name VARCHAR(150);
    v_measurements JSONB;

BEGIN

    -- Retrieve and lock the order

    SELECT order_status
    INTO v_order_status
    FROM customer_order
    WHERE order_id = p_order_id
    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Order % does not exist',
            p_order_id;

    END IF;


    -- Only draft orders can be confirmed

    IF v_order_status <> 'draft' THEN

        RAISE EXCEPTION
            'Only draft orders can be confirmed';

    END IF;


    -- Ensure the order contains dresses

    IF NOT EXISTS (
        SELECT 1
        FROM dress
        WHERE order_id = p_order_id
        AND dress_status <> 'cancelled'
    ) THEN

        RAISE EXCEPTION
            'Cannot confirm an order without dresses';

    END IF;


    -- Process each non-cancelled dress

    FOR v_dress IN

        SELECT d.*
        FROM dress d
        WHERE d.order_id = p_order_id
        AND d.dress_status <> 'cancelled'
        ORDER BY d.dress_id
        FOR UPDATE

    LOOP

        IF v_dress.sizing_type = 'standard' THEN

            -- Retrieve selected size chart measurements

            SELECT
                scs.size_label,
                sc.chart_name,
                scs.measurements

            INTO
                v_size_label,
                v_chart_name,
                v_measurements

            FROM size_chart_size scs

            JOIN size_chart sc
                ON scs.size_chart_id = sc.size_chart_id

            WHERE scs.size_chart_size_id =
                v_dress.size_chart_size_id

            AND sc.is_active = TRUE

            AND (
                v_dress.article_id IS NULL

                OR EXISTS (
                    SELECT 1
                    FROM article a

                    WHERE a.article_id =
                        v_dress.article_id

                    AND a.size_chart_id =
                        scs.size_chart_id

                    AND a.is_active = TRUE
                )
            );


            IF NOT FOUND THEN

                RAISE EXCEPTION
                    'Invalid size chart selection for dress %',
                    v_dress.dress_id;

            END IF;


            -- Reject empty measurement charts

            IF v_measurements = '{}'::JSONB THEN

                RAISE EXCEPTION
                    'Size chart measurements are missing for dress %',
                    v_dress.dress_id;

            END IF;


            -- Create or refresh garment measurement snapshot

            INSERT INTO dress_measurement (
                dress_id,
                size_label,
                source_chart_name,
                measurements
            )

            VALUES (
                v_dress.dress_id,
                v_size_label,
                v_chart_name,
                v_measurements
            )

            ON CONFLICT (dress_id)

            DO UPDATE SET

                size_label = EXCLUDED.size_label,

                source_chart_name =
                    EXCLUDED.source_chart_name,

                measurements = EXCLUDED.measurements,

                recorded_at = CURRENT_TIMESTAMP;


        ELSIF v_dress.sizing_type = 'custom' THEN

            -- Custom garment measurements must already exist

            IF NOT EXISTS (
                SELECT 1
                FROM dress_measurement dm

                WHERE dm.dress_id = v_dress.dress_id

                AND dm.measurements <> '{}'::JSONB
            ) THEN

                RAISE EXCEPTION
                    'Custom garment measurements missing for dress %',
                    v_dress.dress_id;

            END IF;

        END IF;

    END LOOP;


    -- Confirm the order

    UPDATE customer_order

    SET order_status = 'confirmed'

    WHERE order_id = p_order_id;


    RAISE NOTICE
        'Order % confirmed successfully',
        p_order_id;

END;
$$;


CREATE OR REPLACE PROCEDURE sp_start_production(
    p_dress_id INTEGER
)

LANGUAGE plpgsql

AS $$
DECLARE

    v_order_id INTEGER;
    v_order_status VARCHAR(30);
    v_dress_status VARCHAR(30);

BEGIN

    -- Retrieve the parent order ID

    SELECT d.order_id
    INTO v_order_id
    FROM dress d
    WHERE d.dress_id = p_dress_id;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Dress % does not exist',
            p_dress_id;

    END IF;


    -- Lock the parent order

    SELECT o.order_status
    INTO v_order_status
    FROM customer_order o
    WHERE o.order_id = v_order_id
    FOR UPDATE;


    -- Lock and retrieve the dress

    SELECT d.dress_status
    INTO v_dress_status
    FROM dress d
    WHERE d.dress_id = p_dress_id
    AND d.order_id = v_order_id
    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Dress no longer belongs to this order';

    END IF;


    -- Validate order status

    IF v_order_status NOT IN (
        'confirmed',
        'in_production'
    ) THEN

        RAISE EXCEPTION
            'Production requires a confirmed or active order';

    END IF;


    -- Validate dress status

    IF v_dress_status <> 'pending' THEN

        RAISE EXCEPTION
            'Only pending dresses can enter production';

    END IF;


    -- Ensure garment measurements exist

    IF NOT EXISTS (
        SELECT 1
        FROM dress_measurement dm
        WHERE dm.dress_id = p_dress_id
        AND dm.measurements <> '{}'::JSONB
    ) THEN

        RAISE EXCEPTION
            'Garment measurements are missing';

    END IF;


    -- Ensure production stages have been scheduled

    IF NOT EXISTS (
        SELECT 1
        FROM dress_production_stage dps
        WHERE dps.dress_id = p_dress_id
        AND dps.stage_status = 'pending'
    ) THEN

        RAISE EXCEPTION
            'No pending production stages exist for this dress';

    END IF;


    -- Start dress production

    UPDATE dress

    SET dress_status = 'in_production'

    WHERE dress_id = p_dress_id;


    -- Update parent order if necessary

    UPDATE customer_order

    SET order_status = 'in_production'

    WHERE order_id = v_order_id

    AND order_status = 'confirmed';


    RAISE NOTICE
        'Production started for dress % in order %',
        p_dress_id,
        v_order_id;

END;
$$;


-- Remove the old signature when reinstalling on a development database.
DROP PROCEDURE IF EXISTS sp_complete_production_stage(INTEGER);

CREATE OR REPLACE PROCEDURE sp_complete_production_stage(
    p_dress_stage_id INTEGER,
    p_resolves_stage_id INTEGER DEFAULT NULL
)

LANGUAGE plpgsql

AS $$
DECLARE

    v_dress_id INTEGER;
    v_order_id INTEGER;

    v_stage_status VARCHAR(20);
    v_dress_status VARCHAR(30);
    v_order_status VARCHAR(30);

BEGIN

    -- Retrieve related dress and order

    SELECT
        dps.dress_id,
        d.order_id

    INTO
        v_dress_id,
        v_order_id

    FROM dress_production_stage dps

    JOIN dress d
        ON dps.dress_id = d.dress_id

    WHERE dps.dress_stage_id = p_dress_stage_id;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Production stage % does not exist',
            p_dress_stage_id;

    END IF;


    -- Lock parent order

    SELECT order_status
    INTO v_order_status

    FROM customer_order

    WHERE order_id = v_order_id

    FOR UPDATE;


    -- Lock dress

    SELECT dress_status
    INTO v_dress_status

    FROM dress

    WHERE dress_id = v_dress_id
    AND order_id = v_order_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Invalid dress and order relationship';

    END IF;


    -- Lock production stage

    SELECT stage_status
    INTO v_stage_status

    FROM dress_production_stage

    WHERE dress_stage_id = p_dress_stage_id
    AND dress_id = v_dress_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Invalid production stage relationship';

    END IF;


    -- Validate production statuses

    IF v_order_status <> 'in_production'
       OR v_dress_status <> 'in_production' THEN

        RAISE EXCEPTION
            'Order and dress must be in production';

    END IF;


    IF v_stage_status <> 'in_progress' THEN

        RAISE EXCEPTION
            'Only active production stages can be completed';

    END IF;


    -- Check for incomplete employee assignments

    IF EXISTS (
        SELECT 1
        FROM production_assignment pa

        WHERE pa.dress_stage_id = p_dress_stage_id

        AND pa.assignment_status IN (
            'assigned',
            'in_progress'
        )
    ) THEN

        RAISE EXCEPTION
            'Production stage has incomplete employee assignments';

    END IF;


    -- Check for open employee work sessions

    IF EXISTS (
        SELECT 1

        FROM employee_work_session ews

        JOIN production_assignment pa
            ON ews.assignment_id = pa.assignment_id

        WHERE pa.dress_stage_id = p_dress_stage_id

        AND ews.ended_at IS NULL
    ) THEN

        RAISE EXCEPTION
            'Production stage has open work sessions';

    END IF;


    -- Complete the production stage

    UPDATE dress_production_stage

    SET
        stage_status = 'completed',
        completed_at = clock_timestamp()

    WHERE dress_stage_id = p_dress_stage_id;


    -- Explicitly resolve a failed attempt using this successful retry.
    -- The production-stage trigger validates the relationship.
    IF p_resolves_stage_id IS NOT NULL THEN
        UPDATE dress_production_stage
        SET resolved_by_stage_id = p_dress_stage_id
        WHERE dress_stage_id = p_resolves_stage_id
          AND dress_id = v_dress_id
          AND stage_status = 'failed'
          AND resolved_by_stage_id IS NULL;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'No unresolved failed stage % belongs to this dress',
                p_resolves_stage_id;
        END IF;

        -- The same success also resolves earlier failures of this stage
        -- (e.g. quality control failed twice), which would otherwise keep
        -- the dress in production forever.
        UPDATE dress_production_stage failed
        SET resolved_by_stage_id = p_dress_stage_id
        FROM dress_production_stage retry
        WHERE retry.dress_stage_id = p_dress_stage_id
          AND failed.dress_id = retry.dress_id
          AND failed.stage_id = retry.stage_id
          AND failed.stage_status = 'failed'
          AND failed.resolved_by_stage_id IS NULL
          AND failed.completed_at <= retry.started_at;
    END IF;

    -- Check whether all required stages are completed

    IF NOT EXISTS (
        SELECT 1

        FROM dress_production_stage dps

        WHERE dps.dress_id = v_dress_id

        AND dps.stage_status NOT IN ('completed', 'cancelled')
        AND NOT (dps.stage_status = 'failed'
                 AND dps.resolved_by_stage_id IS NOT NULL)
    ) THEN

        -- Complete the dress

        UPDATE dress

        SET dress_status = 'completed'

        WHERE dress_id = v_dress_id;


        RAISE NOTICE
            'Dress % completed',
            v_dress_id;


        -- Check whether all dresses are completed

        IF NOT EXISTS (
            SELECT 1

            FROM dress d

            WHERE d.order_id = v_order_id

            AND d.dress_status NOT IN (
                'completed',
                'cancelled'
            )
        ) THEN

            -- Complete the order

            UPDATE customer_order

            SET order_status = 'completed'

            WHERE order_id = v_order_id;


            RAISE NOTICE
                'Order % production completed',
                v_order_id;

        END IF;

    END IF;


    RAISE NOTICE
        'Production stage % completed successfully',
        p_dress_stage_id;

END;
$$;


CREATE OR REPLACE PROCEDURE sp_cancel_order(
    p_order_id INTEGER,
    p_reason TEXT
)

LANGUAGE plpgsql

AS $$
DECLARE

    v_order_status VARCHAR(30);

BEGIN

    -- Validate cancellation reason

    IF p_reason IS NULL
       OR TRIM(p_reason) = '' THEN

        RAISE EXCEPTION
            'Cancellation reason is required';

    END IF;


    -- Retrieve and lock the order

    SELECT order_status
    INTO v_order_status

    FROM customer_order

    WHERE order_id = p_order_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Order % does not exist',
            p_order_id;

    END IF;


    -- Validate order status

    IF v_order_status NOT IN (
        'draft',
        'confirmed'
    ) THEN

        RAISE EXCEPTION
            'Only draft or confirmed orders can be cancelled';

    END IF;


    -- Lock all dresses belonging to the order

    PERFORM 1

    FROM dress

    WHERE order_id = p_order_id

    ORDER BY dress_id

    FOR UPDATE;


    -- Check whether manufacturing has started

    IF EXISTS (
        SELECT 1
        FROM dress d

        WHERE d.order_id = p_order_id

        AND d.dress_status IN (
            'in_production',
            'completed'
        )
    ) THEN

        RAISE EXCEPTION
            'Cannot cancel an order after production has started';

    END IF;


    -- Check production stage history

    IF EXISTS (
        SELECT 1

        FROM dress_production_stage dps

        JOIN dress d
            ON dps.dress_id = d.dress_id

        WHERE d.order_id = p_order_id

        AND (
            dps.started_at IS NOT NULL

            OR dps.stage_status IN (
                'in_progress',
                'completed',
                'failed'
            )
        )
    ) THEN

        RAISE EXCEPTION
            'Production activity has already been recorded';

    END IF;


    -- Check employee work and assignments

    IF EXISTS (
        SELECT 1

        FROM production_assignment pa

        JOIN dress_production_stage dps
            ON pa.dress_stage_id = dps.dress_stage_id

        JOIN dress d
            ON dps.dress_id = d.dress_id

        WHERE d.order_id = p_order_id

        AND (
            pa.assignment_status IN (
                'in_progress',
                'completed'
            )

            OR EXISTS (
                SELECT 1
                FROM employee_work_session ews
                WHERE ews.assignment_id = pa.assignment_id
            )
        )
    ) THEN

        RAISE EXCEPTION
            'Employee work has already been recorded';

    END IF;


    -- Check delivery activity

    IF EXISTS (
        SELECT 1

        FROM delivery

        WHERE order_id = p_order_id

        AND (
            dispatched_at IS NOT NULL

            OR delivery_status IN (
                'dispatched',
                'delivered',
                'failed'
            )
        )
    ) THEN

        RAISE EXCEPTION
            'Delivery activity has already started';

    END IF;


    -- Cancel pending employee assignments

    UPDATE production_assignment pa

    SET assignment_status = 'cancelled'

    FROM dress_production_stage dps

    JOIN dress d
        ON dps.dress_id = d.dress_id

    WHERE pa.dress_stage_id = dps.dress_stage_id

    AND d.order_id = p_order_id

    AND pa.assignment_status = 'assigned';


    -- Cancel pending production stages

    UPDATE dress_production_stage dps

    SET stage_status = 'cancelled'

    FROM dress d

    WHERE dps.dress_id = d.dress_id

    AND d.order_id = p_order_id

    AND dps.stage_status = 'pending';


    -- Cancel pending dresses

    UPDATE dress

    SET dress_status = 'cancelled'

    WHERE order_id = p_order_id

    AND dress_status = 'pending';


    -- Cancel pending deliveries

    UPDATE delivery

    SET delivery_status = 'cancelled'

    WHERE order_id = p_order_id

    AND delivery_status IN (
        'pending',
        'ready'
    );


    -- Cancel the order and preserve existing notes

    UPDATE customer_order

    SET
        order_status = 'cancelled',

        notes = CONCAT_WS(
            E'\n',
            notes,
            'Cancellation reason: ' || TRIM(p_reason)
        )

    WHERE order_id = p_order_id;


    RAISE NOTICE
        'Order % cancelled successfully',
        p_order_id;

END;
$$;


CREATE OR REPLACE PROCEDURE sp_record_inventory_transaction(
    p_material_id INTEGER,
    p_transaction_type VARCHAR,
    p_quantity NUMERIC,
    p_supplier_id INTEGER DEFAULT NULL,
    p_dress_id INTEGER DEFAULT NULL,
    p_unit_cost NUMERIC DEFAULT NULL,
    p_reference_number VARCHAR DEFAULT NULL,
    p_notes TEXT DEFAULT NULL
)

LANGUAGE plpgsql

AS $$
DECLARE

    v_available_stock NUMERIC;
    v_new_stock NUMERIC;
    v_reorder_level NUMERIC;
    v_is_active BOOLEAN;
    v_transaction_id INTEGER;

BEGIN

    -- Validate quantity

    IF p_quantity IS NULL OR p_quantity <= 0 THEN

        RAISE EXCEPTION
            'Transaction quantity must be positive';

    END IF;


    -- Validate transaction type

    IF p_transaction_type IS NULL
       OR p_transaction_type NOT IN (
            'opening_stock',
            'purchase',
            'production_return',
            'adjustment_in',
            'consumption',
            'supplier_return',
            'wastage',
            'adjustment_out'
       ) THEN

        RAISE EXCEPTION
            'Invalid inventory transaction type';

    END IF;


    -- Retrieve and lock the material

    SELECT
        m.reorder_level,
        m.is_active

    INTO
        v_reorder_level,
        v_is_active

    FROM material m

    WHERE m.material_id = p_material_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Material % does not exist',
            p_material_id;

    END IF;


    IF NOT v_is_active THEN

        RAISE EXCEPTION
            'Cannot record transactions for inactive materials';

    END IF;


    -- Retrieve current stock

    SELECT available_stock

    INTO v_available_stock

    FROM v_inventory_stock

    WHERE material_id = p_material_id;


    -- Calculate resulting stock

    IF p_transaction_type IN (
        'opening_stock',
        'purchase',
        'production_return',
        'adjustment_in'
    ) THEN

        v_new_stock :=
            v_available_stock + p_quantity;

    ELSE

        v_new_stock :=
            v_available_stock - p_quantity;

    END IF;


    -- Prevent negative inventory

    IF v_new_stock < 0 THEN

        RAISE EXCEPTION
            'Insufficient stock. Available: %, Requested: %',
            v_available_stock,
            p_quantity;

    END IF;


    -- Prevent multiple opening stock entries

    IF p_transaction_type = 'opening_stock'
       AND EXISTS (
            SELECT 1
            FROM inventory_transaction it
            WHERE it.material_id = p_material_id
       ) THEN

        RAISE EXCEPTION
            'Opening stock must be the first transaction';

    END IF;


    -- Record inventory transaction

    INSERT INTO inventory_transaction (
        material_id,
        supplier_id,
        dress_id,
        transaction_type,
        quantity,
        unit_cost,
        reference_number,
        notes
    )

    VALUES (
        p_material_id,
        p_supplier_id,
        p_dress_id,
        p_transaction_type,
        p_quantity,
        p_unit_cost,
        p_reference_number,
        p_notes
    )

    RETURNING transaction_id
    INTO v_transaction_id;


    -- Retrieve actual resulting stock

    SELECT available_stock

    INTO v_new_stock

    FROM v_inventory_stock

    WHERE material_id = p_material_id;


    -- Generate stock warnings

    IF v_new_stock = 0 THEN

        RAISE WARNING
            'Material % is out of stock',
            p_material_id;

    ELSIF v_new_stock <= v_reorder_level THEN

        RAISE WARNING
            'Material % has reached its reorder threshold. Remaining: %',
            p_material_id,
            v_new_stock;

    END IF;


    RAISE NOTICE
        'Transaction % recorded. Remaining stock: %',
        v_transaction_id,
        v_new_stock;

END;
$$;


CREATE OR REPLACE PROCEDURE sp_update_payroll_status(
    p_payroll_id INTEGER,
    p_new_status VARCHAR,
    p_notes TEXT DEFAULT NULL
)

LANGUAGE plpgsql

AS $$
DECLARE

    v_current_status VARCHAR(20);
    v_employee_id INTEGER;

BEGIN

    -- Validate requested status

    IF p_new_status IS NULL
       OR p_new_status NOT IN (
            'approved',
            'paid',
            'cancelled'
       ) THEN

        RAISE EXCEPTION
            'Invalid requested payroll status';

    END IF;


    -- Match the employee-first locking order used by payroll generation.
    SELECT employee_id INTO v_employee_id
    FROM employee_payroll WHERE payroll_id = p_payroll_id;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Payroll record % does not exist', p_payroll_id;
    END IF;

    PERFORM 1 FROM employee
    WHERE employee_id = v_employee_id FOR UPDATE;

    -- Retrieve and lock payroll record

    SELECT payroll_status

    INTO v_current_status

    FROM employee_payroll

    WHERE payroll_id = p_payroll_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Payroll record % does not exist',
            p_payroll_id;

    END IF;


    -- Prevent changes to finalized payroll

    IF v_current_status IN (
        'paid',
        'cancelled'
    ) THEN

        RAISE EXCEPTION
            'Finalized payroll records cannot change status';

    END IF;


    -- Validate status transition

    IF NOT (
        (
            v_current_status = 'draft'

            AND p_new_status IN (
                'approved',
                'cancelled'
            )
        )

        OR

        (
            v_current_status = 'approved'

            AND p_new_status IN (
                'paid',
                'cancelled'
            )
        )
    ) THEN

        RAISE EXCEPTION
            'Invalid payroll transition from % to %',
            v_current_status,
            p_new_status;

    END IF;


    -- Require a reason for cancellation

    IF p_new_status = 'cancelled'
       AND (
            p_notes IS NULL
            OR TRIM(p_notes) = ''
       ) THEN

        RAISE EXCEPTION
            'Payroll cancellation requires a reason';

    END IF;


    -- Update payroll record

    UPDATE employee_payroll

    SET

        payroll_status = p_new_status,

        paid_at = CASE

            WHEN p_new_status = 'paid'
                THEN CURRENT_TIMESTAMP

            ELSE NULL

        END,

        notes = CASE

            WHEN p_notes IS NOT NULL
                 AND TRIM(p_notes) <> ''

            THEN CONCAT_WS(
                E'\n',
                notes,
                p_new_status || ': ' || TRIM(p_notes)
            )

            ELSE notes

        END

    WHERE payroll_id = p_payroll_id;


    RAISE NOTICE
        'Payroll % transitioned from % to %',
        p_payroll_id,
        v_current_status,
        p_new_status;

END;
$$;




-- #####################################################
-- PART 5: triggers.sql
-- #####################################################

CREATE OR REPLACE FUNCTION fn_validate_order_status()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
BEGIN

    -- New orders must begin as drafts

    IF TG_OP = 'INSERT' THEN

        IF NEW.order_status <> 'draft' THEN

            RAISE EXCEPTION
                'New orders must have draft status';

        END IF;

        RETURN NEW;

    END IF;


    -- Allow updates that do not change status

    IF OLD.order_status = NEW.order_status THEN

        RETURN NEW;

    END IF;


    -- Validate allowed status transitions

    IF NOT (

        (
            OLD.order_status = 'draft'

            AND NEW.order_status IN (
                'confirmed',
                'cancelled'
            )
        )

        OR

        (
            OLD.order_status = 'confirmed'

            AND NEW.order_status IN (
                'in_production',
                'cancelled'
            )
        )

        OR

        (
            OLD.order_status = 'in_production'

            AND NEW.order_status = 'completed'
        )

    ) THEN

        RAISE EXCEPTION
            'Invalid order status transition from % to %',
            OLD.order_status,
            NEW.order_status;

    END IF;


    -- Validate confirmation requirements

    IF NEW.order_status = 'confirmed' THEN

        IF NOT EXISTS (
            SELECT 1
            FROM dress d
            WHERE d.order_id = NEW.order_id
            AND d.dress_status <> 'cancelled'
        ) THEN

            RAISE EXCEPTION
                'Cannot confirm an order without dresses';

        END IF;


        IF EXISTS (
            SELECT 1

            FROM dress d

            LEFT JOIN dress_measurement dm
                ON d.dress_id = dm.dress_id

            WHERE d.order_id = NEW.order_id

            AND d.dress_status <> 'cancelled'

            AND (
                dm.dress_id IS NULL
                OR dm.measurements = '{}'::JSONB
            )
        ) THEN

            RAISE EXCEPTION
                'All dresses require garment measurements';

        END IF;

    END IF;


    -- Validate production commencement

    IF NEW.order_status = 'in_production' THEN

        IF NOT EXISTS (
            SELECT 1
            FROM dress d
            WHERE d.order_id = NEW.order_id
            AND d.dress_status = 'in_production'
        ) THEN

            RAISE EXCEPTION
                'At least one dress must be in production';

        END IF;

    END IF;


    -- Validate order completion

    IF NEW.order_status = 'completed' THEN

        IF EXISTS (
            SELECT 1
            FROM dress d
            WHERE d.order_id = NEW.order_id
            AND d.dress_status NOT IN (
                'completed',
                'cancelled'
            )
        ) OR NOT EXISTS (
            SELECT 1
            FROM dress d
            WHERE d.order_id = NEW.order_id
            AND d.dress_status = 'completed'
        ) THEN

            RAISE EXCEPTION
                'Order production is not complete';

        END IF;

    END IF;


    -- Validate cancellation

    IF NEW.order_status = 'cancelled' THEN

        IF EXISTS (
            SELECT 1
            FROM dress d
            WHERE d.order_id = NEW.order_id
            AND d.dress_status <> 'cancelled'
        ) THEN

            RAISE EXCEPTION
                'All dresses must be cancelled first';

        END IF;


        IF EXISTS (
            SELECT 1

            FROM dress_production_stage dps

            JOIN dress d
                ON dps.dress_id = d.dress_id

            WHERE d.order_id = NEW.order_id

            AND (
                dps.started_at IS NOT NULL

                OR dps.stage_status IN (
                    'in_progress',
                    'completed',
                    'failed'
                )
            )
        ) THEN

            RAISE EXCEPTION
                'Cannot cancel an order after production activity';

        END IF;

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_validate_order_status

BEFORE INSERT OR UPDATE OF order_status

ON customer_order

FOR EACH ROW

EXECUTE FUNCTION fn_validate_order_status();


CREATE OR REPLACE FUNCTION fn_validate_dress_status()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
DECLARE

    v_order_status VARCHAR(30);

BEGIN

    -- Prevent transferring a dress to another order

    IF TG_OP = 'UPDATE' THEN

        IF OLD.order_id <> NEW.order_id THEN

            RAISE EXCEPTION
                'A dress cannot be transferred to another order';

        END IF;

    END IF;


    -- Retrieve and lock the parent order

    SELECT order_status
    INTO v_order_status

    FROM customer_order

    WHERE order_id = NEW.order_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Parent order does not exist';

    END IF;


    -- Validate newly created dresses

    IF TG_OP = 'INSERT' THEN

        IF NEW.dress_status <> 'pending' THEN

            RAISE EXCEPTION
                'New dresses must have pending status';

        END IF;


        IF v_order_status <> 'draft' THEN

            RAISE EXCEPTION
                'Dresses can only be added to draft orders';

        END IF;

        RETURN NEW;

    END IF;


    -- Preserve sizing references after order confirmation
    IF v_order_status <> 'draft' AND (
        NEW.wearer_id IS DISTINCT FROM OLD.wearer_id
        OR NEW.article_id IS DISTINCT FROM OLD.article_id
        OR NEW.size_chart_size_id IS DISTINCT FROM OLD.size_chart_size_id
        OR NEW.measurement_id IS DISTINCT FROM OLD.measurement_id
        OR NEW.sizing_type IS DISTINCT FROM OLD.sizing_type
    ) THEN
        RAISE EXCEPTION 'Sizing references cannot change after confirmation';
    END IF;

    -- Allow updates without status changes

    IF OLD.dress_status = NEW.dress_status THEN

        RETURN NEW;

    END IF;


    -- Validate status transition

    IF NOT (

        (
            OLD.dress_status = 'pending'

            AND NEW.dress_status IN (
                'in_production',
                'cancelled'
            )
        )

        OR

        (
            OLD.dress_status = 'in_production'

            AND NEW.dress_status = 'completed'
        )

    ) THEN

        RAISE EXCEPTION
            'Invalid dress status transition from % to %',
            OLD.dress_status,
            NEW.dress_status;

    END IF;


    -- Validate production commencement

    IF NEW.dress_status = 'in_production' THEN

        IF v_order_status NOT IN (
            'confirmed',
            'in_production'
        ) THEN

            RAISE EXCEPTION
                'Parent order must be confirmed';

        END IF;


        IF NOT EXISTS (
            SELECT 1

            FROM dress_measurement dm

            WHERE dm.dress_id = NEW.dress_id

            AND dm.measurements <> '{}'::JSONB
        ) THEN

            RAISE EXCEPTION
                'Garment measurements are required';

        END IF;


        IF NOT EXISTS (
            SELECT 1

            FROM dress_production_stage dps

            WHERE dps.dress_id = NEW.dress_id

            AND dps.stage_status = 'pending'
        ) THEN

            RAISE EXCEPTION
                'Production stages must be scheduled first';

        END IF;

    END IF;


    -- Validate dress completion

    IF NEW.dress_status = 'completed' THEN

        IF v_order_status <> 'in_production' THEN

            RAISE EXCEPTION
                'Parent order must be in production';

        END IF;


        IF EXISTS (
            SELECT 1

            FROM dress_production_stage dps

            WHERE dps.dress_id = NEW.dress_id

            AND NOT (
                dps.stage_status IN ('completed', 'cancelled')
                OR (dps.stage_status = 'failed'
                    AND dps.resolved_by_stage_id IS NOT NULL)
            )
        ) OR NOT EXISTS (
            SELECT 1

            FROM dress_production_stage dps

            WHERE dps.dress_id = NEW.dress_id

            AND dps.stage_status = 'completed'
        ) THEN

            RAISE EXCEPTION
                'Dress production is not complete';

        END IF;

    END IF;


    -- Validate cancellation

    IF NEW.dress_status = 'cancelled' THEN

        IF v_order_status NOT IN (
            'draft',
            'confirmed'
        ) THEN

            RAISE EXCEPTION
                'Cannot cancel a dress after order production begins';

        END IF;


        IF EXISTS (
            SELECT 1

            FROM dress_production_stage dps

            WHERE dps.dress_id = NEW.dress_id

            AND (
                dps.started_at IS NOT NULL

                OR dps.stage_status <> 'cancelled'
            )
        ) THEN

            RAISE EXCEPTION
                'Production stages must be cancelled before cancelling the dress';

        END IF;

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_validate_dress_status

BEFORE INSERT OR UPDATE

ON dress

FOR EACH ROW

EXECUTE FUNCTION fn_validate_dress_status();


CREATE OR REPLACE FUNCTION fn_validate_production_stage()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
DECLARE

    v_dress_status VARCHAR(30);
    v_resolution RECORD;

BEGIN

    -- Prevent changing the identity of a stage

    IF TG_OP = 'UPDATE' THEN

        IF OLD.dress_id <> NEW.dress_id
           OR OLD.stage_id <> NEW.stage_id THEN

            RAISE EXCEPTION
                'Production stage identity cannot be changed';

        END IF;

    END IF;


    -- Retrieve and lock the parent dress

    SELECT dress_status
    INTO v_dress_status

    FROM dress

    WHERE dress_id = NEW.dress_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Parent dress does not exist';

    END IF;


    -- Validate newly scheduled stages

    IF TG_OP = 'INSERT' THEN

        IF NEW.stage_status <> 'pending' THEN

            RAISE EXCEPTION
                'New production stages must be pending';

        END IF;


        IF v_dress_status NOT IN (
            'pending',
            'in_production'
        ) THEN

            RAISE EXCEPTION
                'Cannot schedule stages for finalized dresses';

        END IF;


        IF NEW.started_at IS NOT NULL
           OR NEW.completed_at IS NOT NULL THEN

            RAISE EXCEPTION
                'Pending stages cannot have actual timestamps';

        END IF;

        RETURN NEW;

    END IF;

    -- Validate production failure resolution

    IF NEW.resolved_by_stage_id
        IS DISTINCT FROM OLD.resolved_by_stage_id THEN

        -- Only failed stages can be resolved

        IF OLD.stage_status <> 'failed'

           OR NEW.stage_status <> 'failed' THEN

            RAISE EXCEPTION
                'Only failed production stages can be resolved';

        END IF;


        -- Protect previously recorded resolutions

        IF OLD.resolved_by_stage_id IS NOT NULL THEN

            RAISE EXCEPTION
                'An existing failure resolution cannot be modified';

        END IF;


        -- Dress must still be in production

        IF v_dress_status <> 'in_production' THEN

            RAISE EXCEPTION
                'Failure resolution requires an active dress';

        END IF;


        -- Retrieve resolving stage

        SELECT
            dress_stage_id,
            dress_id,
            stage_id,
            stage_status,
            started_at,
            completed_at

        INTO v_resolution

        FROM dress_production_stage

        WHERE dress_stage_id = NEW.resolved_by_stage_id;


        IF NOT FOUND THEN

            RAISE EXCEPTION
                'Resolving production stage does not exist';

        END IF;


        -- Validate dress identity

        IF v_resolution.dress_id <> NEW.dress_id THEN

            RAISE EXCEPTION
                'Resolving stage must belong to the same dress';

        END IF;


        -- Validate production stage identity

        IF v_resolution.stage_id <> NEW.stage_id THEN

            RAISE EXCEPTION
                'Resolving stage must represent the same production stage';

        END IF;


        -- Resolving stage must be successful

        IF v_resolution.stage_status <> 'completed' THEN

            RAISE EXCEPTION
                'Resolving stage must be completed';

        END IF;


        -- Resolving attempt must follow the failure

        IF OLD.completed_at IS NULL

           OR v_resolution.started_at IS NULL

           OR v_resolution.started_at < OLD.completed_at THEN

            RAISE EXCEPTION
                'Resolving attempt must occur after the failed attempt';

        END IF;

    END IF;

    -- Protect timestamps from independent modifications

    IF OLD.stage_status = NEW.stage_status THEN

        IF NEW.started_at IS DISTINCT FROM OLD.started_at

           OR NEW.completed_at IS DISTINCT FROM OLD.completed_at THEN

            RAISE EXCEPTION
                'Actual timestamps cannot be modified directly';

        END IF;

        RETURN NEW;

    END IF;


    -- Validate allowed status transitions

    IF NOT (

        (
            OLD.stage_status = 'pending'

            AND NEW.stage_status IN (
                'in_progress',
                'cancelled'
            )
        )

        OR

        (
            OLD.stage_status = 'in_progress'

            AND NEW.stage_status IN (
                'completed',
                'failed'
            )
        )

    ) THEN

        RAISE EXCEPTION
            'Invalid stage transition from % to %',
            OLD.stage_status,
            NEW.stage_status;

    END IF;


    -- Start production stage

    IF NEW.stage_status = 'in_progress' THEN

        IF v_dress_status <> 'in_production' THEN

            RAISE EXCEPTION
                'Dress must be in production before starting a stage';

        END IF;

        NEW.started_at := clock_timestamp();
        NEW.completed_at := NULL;

    END IF;


    -- Complete or fail production stage

    IF NEW.stage_status IN (
        'completed',
        'failed'
    ) THEN

        IF v_dress_status <> 'in_production' THEN

            RAISE EXCEPTION
                'Parent dress must be in production';

        END IF;


        -- Ensure no employee work sessions remain open

        IF EXISTS (
            SELECT 1

            FROM employee_work_session ews

            JOIN production_assignment pa
                ON ews.assignment_id = pa.assignment_id

            WHERE pa.dress_stage_id = NEW.dress_stage_id

            AND ews.ended_at IS NULL
        ) THEN

            RAISE EXCEPTION
                'Production stage has open work sessions';

        END IF;


        -- Finalizing a stage requires finished or cancelled assignments

        IF EXISTS (
                SELECT 1

                FROM production_assignment pa

                WHERE pa.dress_stage_id = NEW.dress_stage_id

                AND pa.assignment_status IN (
                    'assigned',
                    'in_progress'
                )
           ) THEN

            RAISE EXCEPTION
                'Production stage has incomplete assignments';

        END IF;


        NEW.started_at := OLD.started_at;
        NEW.completed_at := clock_timestamp();

    END IF;


    -- Cancel pending stage

    IF NEW.stage_status = 'cancelled' THEN

        IF EXISTS (
            SELECT 1

            FROM production_assignment pa

            WHERE pa.dress_stage_id = NEW.dress_stage_id

            AND pa.assignment_status <> 'cancelled'
        ) THEN

            RAISE EXCEPTION
                'Employee assignments must be cancelled first';

        END IF;

        NEW.started_at := NULL;
        NEW.completed_at := NULL;

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_validate_production_stage

BEFORE INSERT OR UPDATE

ON dress_production_stage

FOR EACH ROW

EXECUTE FUNCTION fn_validate_production_stage();


CREATE OR REPLACE FUNCTION fn_validate_production_assignment()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
DECLARE

    v_stage_status VARCHAR(20);
    v_employee_active BOOLEAN;
    v_compensation_type VARCHAR(20);

BEGIN

    -- Retrieve and lock the production stage

    SELECT stage_status
    INTO v_stage_status

    FROM dress_production_stage

    WHERE dress_stage_id = NEW.dress_stage_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Production stage does not exist';

    END IF;


    -- Validate new assignments

    IF TG_OP = 'INSERT' THEN

        IF NEW.assignment_status <> 'assigned' THEN

            RAISE EXCEPTION
                'New assignments must have assigned status';

        END IF;


        IF v_stage_status NOT IN (
            'pending',
            'in_progress'
        ) THEN

            RAISE EXCEPTION
                'Cannot assign employees to finalized stages';

        END IF;


        SELECT
            e.is_active,
            e.compensation_type

        INTO
            v_employee_active,
            v_compensation_type

        FROM employee e

        WHERE e.employee_id = NEW.employee_id;


        IF NOT FOUND THEN

            RAISE EXCEPTION
                'Employee does not exist';

        END IF;


        IF NOT v_employee_active THEN

            RAISE EXCEPTION
                'Cannot assign work to inactive employees';

        END IF;


        IF NEW.compensation_type <>
            v_compensation_type THEN

            RAISE EXCEPTION
                'Assignment compensation type must match employee compensation type';

        END IF;


        NEW.assigned_at := clock_timestamp();
        NEW.completed_at := NULL;

        RETURN NEW;

    END IF;


    -- Protect assignment identity

    IF NEW.employee_id <> OLD.employee_id

       OR NEW.dress_stage_id <> OLD.dress_stage_id

       OR NEW.compensation_type <> OLD.compensation_type

       OR NEW.assigned_at IS DISTINCT FROM OLD.assigned_at THEN

        RAISE EXCEPTION
            'Assignment identity cannot be modified';

    END IF;


    -- Protect finalized assignments

    IF OLD.assignment_status IN (
        'completed',
        'cancelled'
    ) THEN

        IF NEW IS DISTINCT FROM OLD THEN

            RAISE EXCEPTION
                'Finalized assignments cannot be modified';

        END IF;

        RETURN NEW;

    END IF;


    -- Protect agreed compensation after work starts

    IF (OLD.assignment_status <> 'assigned' OR NEW.assignment_status = 'in_progress')

       AND NEW.agreed_piece_payment
           IS DISTINCT FROM OLD.agreed_piece_payment THEN

        RAISE EXCEPTION
            'Agreed piece payment cannot change after work starts';

    END IF;


    -- Handle updates without status changes

    IF NEW.assignment_status = OLD.assignment_status THEN

        IF NEW.completed_at
            IS DISTINCT FROM OLD.completed_at THEN

            RAISE EXCEPTION
                'Completion timestamp cannot be modified directly';

        END IF;

        RETURN NEW;

    END IF;


    -- Validate status transitions

    IF NOT (

        (
            OLD.assignment_status = 'assigned'

            AND NEW.assignment_status IN (
                'in_progress',
                'cancelled'
            )
        )

        OR

        (
            OLD.assignment_status = 'in_progress'

            AND NEW.assignment_status IN (
                'completed',
                'cancelled'
            )
        )

    ) THEN

        RAISE EXCEPTION
            'Invalid assignment transition from % to %',
            OLD.assignment_status,
            NEW.assignment_status;

    END IF;


    -- Start assignment

    IF NEW.assignment_status = 'in_progress' THEN

        IF v_stage_status <> 'in_progress' THEN

            RAISE EXCEPTION
                'Production stage must be active';

        END IF;


        IF NOT EXISTS (
            SELECT 1
            FROM employee e
            WHERE e.employee_id = NEW.employee_id
            AND e.is_active = TRUE
        ) THEN

            RAISE EXCEPTION
                'Employee is inactive';

        END IF;

        NEW.completed_at := NULL;

    END IF;


    -- Complete or cancel assignment

    IF NEW.assignment_status IN (
        'completed',
        'cancelled'
    ) THEN

        IF EXISTS (
            SELECT 1

            FROM employee_work_session ews

            WHERE ews.assignment_id = NEW.assignment_id

            AND ews.ended_at IS NULL
        ) THEN

            RAISE EXCEPTION
                'Close all work sessions before finalizing assignment';

        END IF;

    END IF;


    -- Complete assignment

    IF NEW.assignment_status = 'completed' THEN

        IF v_stage_status <> 'in_progress' THEN

            RAISE EXCEPTION
                'Production stage must be active';

        END IF;


        IF NOT EXISTS (
            SELECT 1

            FROM employee_work_session ews

            WHERE ews.assignment_id = NEW.assignment_id

            AND ews.ended_at IS NOT NULL
        ) THEN

            RAISE EXCEPTION
                'No completed work sessions exist for this assignment';

        END IF;


        NEW.completed_at := clock_timestamp();

    ELSE

        NEW.completed_at := NULL;

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_validate_production_assignment

BEFORE INSERT OR UPDATE

ON production_assignment

FOR EACH ROW

EXECUTE FUNCTION fn_validate_production_assignment();


CREATE OR REPLACE FUNCTION fn_validate_work_session()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
DECLARE

    v_employee_id INTEGER;
    v_assignment_status VARCHAR(20);
    v_stage_status VARCHAR(20);
    v_employee_active BOOLEAN;

BEGIN

    -- Protect existing session identity

    IF TG_OP = 'UPDATE' THEN

        IF NEW.assignment_id <> OLD.assignment_id

           OR NEW.started_at
               IS DISTINCT FROM OLD.started_at THEN

            RAISE EXCEPTION
                'Session assignment and start time cannot be changed';

        END IF;


        -- Protect completed sessions

        IF OLD.ended_at IS NOT NULL THEN

            IF NEW IS DISTINCT FROM OLD THEN

                RAISE EXCEPTION
                    'Completed work sessions cannot be modified';

            END IF;

            RETURN NEW;

        END IF;

    END IF;


    -- Lock the stage before the assignment, coordinating with finalization.
    PERFORM 1
    FROM dress_production_stage dps
    JOIN production_assignment pa ON pa.dress_stage_id = dps.dress_stage_id
    WHERE pa.assignment_id = NEW.assignment_id
    FOR UPDATE OF dps;

    -- Retrieve and lock the assignment

    SELECT
        pa.employee_id,
        pa.assignment_status

    INTO
        v_employee_id,
        v_assignment_status

    FROM production_assignment pa

    WHERE pa.assignment_id = NEW.assignment_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Production assignment does not exist';

    END IF;


    -- Lock the employee to serialize work sessions

    SELECT e.is_active

    INTO v_employee_active

    FROM employee e

    WHERE e.employee_id = v_employee_id

    FOR UPDATE;


    -- Validate new work sessions

    IF TG_OP = 'INSERT' THEN

        IF NOT v_employee_active THEN

            RAISE EXCEPTION
                'Inactive employees cannot start work sessions';

        END IF;


        IF v_assignment_status <> 'in_progress' THEN

            RAISE EXCEPTION
                'Assignment must be in progress';

        END IF;


        SELECT dps.stage_status

        INTO v_stage_status

        FROM production_assignment pa

        JOIN dress_production_stage dps
            ON pa.dress_stage_id = dps.dress_stage_id

        WHERE pa.assignment_id = NEW.assignment_id;


        IF v_stage_status <> 'in_progress' THEN

            RAISE EXCEPTION
                'Production stage must be in progress';

        END IF;


        -- New sessions begin immediately

        NEW.started_at := clock_timestamp();
        NEW.ended_at := NULL;

    END IF;


    -- Validate session duration

    IF NEW.ended_at IS NOT NULL THEN

        IF NEW.ended_at <= NEW.started_at THEN

            RAISE EXCEPTION
                'Session end must be after its start';

        END IF;


        IF NEW.ended_at > clock_timestamp() THEN

            RAISE EXCEPTION
                'Session cannot end in the future';

        END IF;

    END IF;


    -- Prevent overlapping employee work sessions

    IF EXISTS (
        SELECT 1

        FROM employee_work_session ews

        JOIN production_assignment pa
            ON ews.assignment_id = pa.assignment_id

        WHERE pa.employee_id = v_employee_id

        AND ews.session_id
            IS DISTINCT FROM NEW.session_id

        AND tstzrange(
            ews.started_at,
            ews.ended_at,
            '[)'
        ) && tstzrange(
            NEW.started_at,
            NEW.ended_at,
            '[)'
        )
    ) THEN

        RAISE EXCEPTION
            'Employee already has an overlapping work session';

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_validate_work_session

BEFORE INSERT OR UPDATE

ON employee_work_session

FOR EACH ROW

EXECUTE FUNCTION fn_validate_work_session();


CREATE OR REPLACE FUNCTION fn_validate_inventory_transaction()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
DECLARE

    v_material_active BOOLEAN;
    v_current_stock NUMERIC;
    v_stock_change NUMERIC;
    v_resulting_stock NUMERIC;
    v_net_consumed NUMERIC;

BEGIN

    -- Protect historical inventory transactions

    IF TG_OP IN ('UPDATE', 'DELETE') THEN

        RAISE EXCEPTION
            'Inventory transactions cannot be modified or deleted. Record a corrective transaction instead';

    END IF;


    -- Retrieve and lock material

    SELECT is_active

    INTO v_material_active

    FROM material

    WHERE material_id = NEW.material_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Material does not exist';

    END IF;


    IF NOT v_material_active THEN

        RAISE EXCEPTION
            'Cannot record transactions for inactive materials';

    END IF;


    -- Validate transaction quantity

    IF NEW.quantity IS NULL
       OR NEW.quantity <= 0 THEN

        RAISE EXCEPTION
            'Transaction quantity must be positive';

    END IF;


    -- Opening stock must be the first transaction

    IF NEW.transaction_type = 'opening_stock'
       AND EXISTS (
            SELECT 1

            FROM inventory_transaction

            WHERE material_id = NEW.material_id
       ) THEN

        RAISE EXCEPTION
            'Opening stock has already been established';

    END IF;


    -- Retrieve current stock

    SELECT available_stock

    INTO v_current_stock

    FROM v_inventory_stock

    WHERE material_id = NEW.material_id;


    -- Determine direction of stock movement

    v_stock_change := CASE

        WHEN NEW.transaction_type IN (
            'opening_stock',
            'purchase',
            'production_return',
            'adjustment_in'
        )

        THEN NEW.quantity

        ELSE -NEW.quantity

    END;


    v_resulting_stock :=
        v_current_stock + v_stock_change;


    -- Prevent negative stock

    IF v_resulting_stock < 0 THEN

        RAISE EXCEPTION
            'Insufficient stock. Available: %, requested: %',
            v_current_stock,
            NEW.quantity;

    END IF;


    -- Validate production returns

    IF NEW.transaction_type = 'production_return' THEN

        SELECT COALESCE(
            SUM(
                CASE

                    WHEN transaction_type = 'consumption'
                        THEN quantity

                    WHEN transaction_type = 'production_return'
                        THEN -quantity

                    ELSE 0

                END
            ),
            0
        )

        INTO v_net_consumed

        FROM inventory_transaction

        WHERE material_id = NEW.material_id

        AND dress_id = NEW.dress_id;


        IF NEW.quantity > v_net_consumed THEN

            RAISE EXCEPTION
                'Return quantity exceeds net consumed quantity. Maximum return: %',
                v_net_consumed;

        END IF;

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_validate_inventory_transaction

BEFORE INSERT OR UPDATE OR DELETE

ON inventory_transaction

FOR EACH ROW

EXECUTE FUNCTION fn_validate_inventory_transaction();


CREATE OR REPLACE FUNCTION fn_validate_employee_compensation()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
DECLARE

    v_compensation_type VARCHAR(20);
    v_hire_date DATE;

BEGIN

    -- Protect compensation history

    IF TG_OP = 'DELETE' THEN

        RAISE EXCEPTION
            'Compensation records cannot be deleted';

    END IF;


    -- Prevent transferring compensation records

    IF TG_OP = 'UPDATE' THEN

        IF NEW.employee_id <> OLD.employee_id THEN

            RAISE EXCEPTION
                'Compensation record cannot be transferred to another employee';

        END IF;

    END IF;


    -- Retrieve and lock employee

    SELECT
        compensation_type,
        hire_date

    INTO
        v_compensation_type,
        v_hire_date

    FROM employee

    WHERE employee_id = NEW.employee_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Employee does not exist';

    END IF;


    -- Only wage employees receive new wage agreements

    IF TG_OP = 'INSERT'
       AND v_compensation_type <> 'wage' THEN

        RAISE EXCEPTION
            'Weekly wage agreements are only applicable to wage employees';

    END IF;


    -- Validate effective dates

    IF NEW.effective_from < v_hire_date THEN

        RAISE EXCEPTION
            'Compensation cannot begin before employee hire date';

    END IF;


    IF NEW.effective_to IS NOT NULL

       AND NEW.effective_to < NEW.effective_from THEN

        RAISE EXCEPTION
            'Invalid compensation period';

    END IF;


    -- Prevent overlapping compensation periods

    IF EXISTS (
        SELECT 1

        FROM employee_compensation ec

        WHERE ec.employee_id = NEW.employee_id

        AND ec.compensation_id
            IS DISTINCT FROM NEW.compensation_id

        AND daterange(
            ec.effective_from,
            ec.effective_to,
            '[]'
        ) && daterange(
            NEW.effective_from,
            NEW.effective_to,
            '[]'
        )
    ) THEN

        RAISE EXCEPTION
            'Compensation period overlaps an existing agreement';

    END IF;


    -- Protect agreements used by approved or paid payroll

    IF TG_OP = 'UPDATE' THEN

        IF EXISTS (
            SELECT 1

            FROM employee_payroll ep

            WHERE ep.employee_id = OLD.employee_id

            AND ep.payroll_status IN (
                'approved',
                'paid'
            )

            AND daterange(
                ep.period_start,
                ep.period_end,
                '[]'
            ) && daterange(
                OLD.effective_from,
                OLD.effective_to,
                '[]'
            )

            AND (
                NEW.weekly_wage
                    IS DISTINCT FROM OLD.weekly_wage

                OR NEW.overtime_hourly_rate
                    IS DISTINCT FROM OLD.overtime_hourly_rate

                OR NOT (
                    daterange(
                        NEW.effective_from,
                        NEW.effective_to,
                        '[]'
                    ) @> daterange(
                        ep.period_start,
                        ep.period_end,
                        '[]'
                    )
                )
            )
        ) THEN

            RAISE EXCEPTION
                'Cannot modify compensation terms used by approved or paid payroll';

        END IF;

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_validate_employee_compensation

BEFORE INSERT OR UPDATE OR DELETE

ON employee_compensation

FOR EACH ROW

EXECUTE FUNCTION fn_validate_employee_compensation();


CREATE OR REPLACE FUNCTION fn_validate_payroll()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
BEGIN

    -- Prevent deletion of payroll history

    IF TG_OP = 'DELETE' THEN

        RAISE EXCEPTION
            'Payroll records cannot be deleted. Cancel the record instead';

    END IF;


    -- Lock employee to coordinate payroll operations

    PERFORM 1

    FROM employee

    WHERE employee_id = NEW.employee_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Employee does not exist';

    END IF;


    -- Validate weekly payroll period

    IF NEW.period_end - NEW.period_start <> 6 THEN

        RAISE EXCEPTION
            'Payroll period must cover exactly seven days';

    END IF;


    -- Prevent payroll for unfinished periods

    IF NEW.period_end >=
        (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Karachi')::DATE THEN

        RAISE EXCEPTION
            'Payroll period must have ended';

    END IF;


    -- Validate newly created payroll records

    IF TG_OP = 'INSERT' THEN

        IF NEW.payroll_status <> 'draft' THEN

            RAISE EXCEPTION
                'New payroll records must have draft status';

        END IF;

    END IF;


    -- Protect existing payroll records

    IF TG_OP = 'UPDATE' THEN

        -- Protect payroll identity

        IF NEW.employee_id <> OLD.employee_id

           OR NEW.period_start <> OLD.period_start

           OR NEW.period_end <> OLD.period_end

           OR NEW.payroll_id <> OLD.payroll_id

           OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN

            RAISE EXCEPTION
                'Payroll identity and period cannot be modified';

        END IF;


        -- Protect finalized payroll records

        IF OLD.payroll_status IN (
            'paid',
            'cancelled'
        ) THEN

            RAISE EXCEPTION
                'Finalized payroll records cannot be modified';

        END IF;


        -- Protect approved financial amounts

        IF OLD.payroll_status <> 'draft'

           OR NEW.payroll_status <> 'draft' THEN

            IF NEW.regular_wages
                IS DISTINCT FROM OLD.regular_wages

               OR NEW.overtime_earnings
                IS DISTINCT FROM OLD.overtime_earnings

               OR NEW.piece_earnings
                IS DISTINCT FROM OLD.piece_earnings

               OR NEW.deductions
                IS DISTINCT FROM OLD.deductions THEN

                RAISE EXCEPTION
                    'Financial amounts can only be modified while payroll is in draft';

            END IF;

        END IF;


        -- Validate status transitions

        IF NEW.payroll_status <> OLD.payroll_status THEN

            IF NOT (

                (
                    OLD.payroll_status = 'draft'

                    AND NEW.payroll_status IN (
                        'approved',
                        'cancelled'
                    )
                )

                OR

                (
                    OLD.payroll_status = 'approved'

                    AND NEW.payroll_status IN (
                        'paid',
                        'cancelled'
                    )
                )

            ) THEN

                RAISE EXCEPTION
                    'Invalid payroll transition from % to %',
                    OLD.payroll_status,
                    NEW.payroll_status;

            END IF;

        END IF;

    END IF;


    -- Prevent overlapping active payroll periods

    IF NEW.payroll_status <> 'cancelled'

       AND EXISTS (
            SELECT 1

            FROM employee_payroll ep

            WHERE ep.employee_id = NEW.employee_id

            AND ep.payroll_id
                IS DISTINCT FROM NEW.payroll_id

            AND ep.payroll_status <> 'cancelled'

            AND daterange(
                ep.period_start,
                ep.period_end,
                '[]'
            ) && daterange(
                NEW.period_start,
                NEW.period_end,
                '[]'
            )
       ) THEN

        RAISE EXCEPTION
            'Payroll period overlaps an existing non-cancelled payroll';

    END IF;


    -- Automatically record payment timestamp

    IF NEW.payroll_status = 'paid' THEN

        NEW.paid_at := clock_timestamp();

    ELSE

        NEW.paid_at := NULL;

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_validate_payroll

BEFORE INSERT OR UPDATE OR DELETE

ON employee_payroll

FOR EACH ROW

EXECUTE FUNCTION fn_validate_payroll();


CREATE OR REPLACE FUNCTION fn_protect_dress_measurement()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
DECLARE

    v_dress_id INTEGER;
    v_order_id INTEGER;
    v_order_status VARCHAR(30);
    v_dress_status VARCHAR(30);

BEGIN

    -- Determine affected dress

    IF TG_OP = 'DELETE' THEN

        v_dress_id := OLD.dress_id;

    ELSE

        v_dress_id := NEW.dress_id;

    END IF;


    -- Prevent transferring measurement snapshots

    IF TG_OP = 'UPDATE' THEN

        IF NEW.dress_id <> OLD.dress_id THEN

            RAISE EXCEPTION
                'Measurement snapshot cannot be transferred to another dress';

        END IF;

    END IF;


    -- Retrieve parent order ID

    SELECT order_id

    INTO v_order_id

    FROM dress

    WHERE dress_id = v_dress_id;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Dress does not exist';

    END IF;


    -- Lock parent order

    SELECT order_status

    INTO v_order_status

    FROM customer_order

    WHERE order_id = v_order_id

    FOR UPDATE;


    -- Lock dress

    SELECT dress_status

    INTO v_dress_status

    FROM dress

    WHERE dress_id = v_dress_id

    FOR UPDATE;


    -- Protect confirmed measurement snapshots

    IF v_order_status <> 'draft' THEN

        RAISE EXCEPTION
            'Garment measurements cannot be modified after order confirmation';

    END IF;


    IF v_dress_status <> 'pending' THEN

        RAISE EXCEPTION
            'Measurements can only be modified for pending dresses';

    END IF;


    -- Allow deletion for draft orders

    IF TG_OP = 'DELETE' THEN

        RETURN OLD;

    END IF;


    -- Validate measurement structure

    IF NEW.measurements IS NULL

       OR jsonb_typeof(NEW.measurements) <> 'object'

       OR NEW.measurements = '{}'::JSONB THEN

        RAISE EXCEPTION
            'Garment measurements must be a non-empty JSON object';

    END IF;


    -- All measurement values must be numeric

    IF EXISTS (
        SELECT 1

        FROM jsonb_each(NEW.measurements) AS m

        WHERE jsonb_typeof(m.value) <> 'number'
    ) THEN

        RAISE EXCEPTION
            'All garment measurement values must be numeric';

    END IF;


    -- All measurement values must be positive

    IF EXISTS (
        SELECT 1

        FROM jsonb_each_text(NEW.measurements) AS m

        WHERE m.value::NUMERIC <= 0
    ) THEN

        RAISE EXCEPTION
            'All garment measurements must be positive';

    END IF;


    -- Record latest snapshot timestamp

    NEW.recorded_at := clock_timestamp();


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_protect_dress_measurement

BEFORE INSERT OR UPDATE OR DELETE

ON dress_measurement

FOR EACH ROW

EXECUTE FUNCTION fn_protect_dress_measurement();


CREATE OR REPLACE FUNCTION fn_validate_delivery()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
DECLARE

    v_order_status VARCHAR(30);

BEGIN

    -- Protect delivery identity

    IF TG_OP = 'UPDATE' THEN

        IF NEW.order_id <> OLD.order_id

           OR NEW.delivery_id <> OLD.delivery_id THEN

            RAISE EXCEPTION
                'Delivery identity cannot be modified';

        END IF;

    END IF;


    -- Retrieve and lock parent order

    SELECT order_status

    INTO v_order_status

    FROM customer_order

    WHERE order_id = NEW.order_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Parent order does not exist';

    END IF;


    -- Validate new deliveries

    IF TG_OP = 'INSERT' THEN

        IF NEW.delivery_status <> 'pending' THEN

            RAISE EXCEPTION
                'New deliveries must have pending status';

        END IF;


        IF v_order_status = 'cancelled' THEN

            RAISE EXCEPTION
                'Cannot schedule delivery for a cancelled order';

        END IF;


        NEW.dispatched_at := NULL;
        NEW.delivered_at := NULL;

        RETURN NEW;

    END IF;


    -- Protect finalized deliveries

    IF OLD.delivery_status IN (
        'delivered',
        'cancelled',
        'failed'
    ) THEN

        IF NEW IS DISTINCT FROM OLD THEN

            RAISE EXCEPTION
                'Finalized deliveries cannot be modified';

        END IF;

        RETURN NEW;

    END IF;


    -- Protect delivery method after dispatch

    IF OLD.delivery_status = 'dispatched'

       AND NEW.delivery_method <> OLD.delivery_method THEN

        RAISE EXCEPTION
            'Delivery method cannot change after dispatch';

    END IF;


    -- Preserve courier details once dispatch has occurred.
    IF OLD.delivery_status = 'dispatched' AND (
        NEW.courier_name IS DISTINCT FROM OLD.courier_name
        OR NEW.tracking_number IS DISTINCT FROM OLD.tracking_number
        OR NEW.delivery_address IS DISTINCT FROM OLD.delivery_address
    ) THEN
        RAISE EXCEPTION 'Courier details cannot change after dispatch';
    END IF;

    -- Prevent independent timestamp modifications

    IF NEW.delivery_status = OLD.delivery_status THEN

        IF NEW.dispatched_at
            IS DISTINCT FROM OLD.dispatched_at

           OR NEW.delivered_at
            IS DISTINCT FROM OLD.delivered_at THEN

            RAISE EXCEPTION
                'Actual delivery timestamps cannot be modified directly';

        END IF;

        RETURN NEW;

    END IF;


    -- Validate status transitions

    IF NOT (

        (
            OLD.delivery_status = 'pending'

            AND NEW.delivery_status IN (
                'ready',
                'cancelled'
            )
        )

        OR

        (
            OLD.delivery_status = 'ready'

            AND NEW.delivery_status IN (
                'dispatched',
                'cancelled'
            )
        )

        OR

        (
            OLD.delivery_status = 'ready'

            AND NEW.delivery_status = 'delivered'

            AND NEW.delivery_method = 'pickup'
        )

        OR

        (
            OLD.delivery_status = 'dispatched'

            AND NEW.delivery_status IN (
                'delivered',
                'failed'
            )
        )

    ) THEN

        RAISE EXCEPTION
            'Invalid delivery transition from % to %',
            OLD.delivery_status,
            NEW.delivery_status;

    END IF;


    -- Validate delivery readiness

    IF NEW.delivery_status IN (
        'ready',
        'dispatched',
        'delivered'
    ) THEN

        IF v_order_status NOT IN (
            'in_production',
            'completed'
        ) THEN

            RAISE EXCEPTION
                'Order is not eligible for delivery';

        END IF;


        -- Delivery must contain at least one dress

        IF NOT EXISTS (
            SELECT 1

            FROM delivery_item di

            WHERE di.delivery_id = NEW.delivery_id
        ) THEN

            RAISE EXCEPTION
                'Delivery must contain at least one dress';

        END IF;


        -- All included dresses must be completed

        IF EXISTS (
            SELECT 1

            FROM delivery_item di

            JOIN dress d
                ON di.dress_id = d.dress_id

            WHERE di.delivery_id = NEW.delivery_id

            AND d.dress_status <> 'completed'
        ) THEN

            RAISE EXCEPTION
                'All dresses in the delivery must be completed';

        END IF;

    END IF;


    -- Preserve existing actual timestamps

    NEW.dispatched_at := OLD.dispatched_at;
    NEW.delivered_at := OLD.delivered_at;


    -- Validate courier dispatch

    IF NEW.delivery_status = 'dispatched' THEN

        IF NEW.delivery_method = 'pickup' THEN

            RAISE EXCEPTION
                'Customer pickups do not require dispatch';

        END IF;


        IF NULLIF(TRIM(NEW.courier_name), '') IS NULL

           OR NULLIF(TRIM(NEW.tracking_number), '') IS NULL

           OR NULLIF(TRIM(NEW.delivery_address), '') IS NULL THEN

            RAISE EXCEPTION
                'Courier name, tracking number and address are required before dispatch';

        END IF;


        NEW.dispatched_at := clock_timestamp();

    END IF;


    -- Record successful delivery or collection

    IF NEW.delivery_status = 'delivered' THEN

        NEW.delivered_at := clock_timestamp();

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_validate_delivery

BEFORE INSERT OR UPDATE

ON delivery

FOR EACH ROW

EXECUTE FUNCTION fn_validate_delivery();


CREATE OR REPLACE FUNCTION fn_validate_delivery_item()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
DECLARE

    v_delivery_id INTEGER;
    v_dress_id INTEGER;
    v_order_id INTEGER;

    v_delivery_status VARCHAR(30);
    v_dress_status VARCHAR(30);
    v_order_status VARCHAR(30);

BEGIN

    -- Prevent direct modification of delivery items

    IF TG_OP = 'UPDATE' THEN

        RAISE EXCEPTION
            'Delivery items cannot be updated directly. Remove and reinsert the item instead';

    END IF;


    -- Identify affected records

    IF TG_OP = 'DELETE' THEN

        v_delivery_id := OLD.delivery_id;
        v_dress_id := OLD.dress_id;
        v_order_id := OLD.order_id;

    ELSE

        v_delivery_id := NEW.delivery_id;
        v_dress_id := NEW.dress_id;
        v_order_id := NEW.order_id;

    END IF;


    -- Retrieve and lock parent order

    SELECT order_status

    INTO v_order_status

    FROM customer_order

    WHERE order_id = v_order_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Parent order does not exist';

    END IF;


    -- Retrieve and lock delivery

    SELECT delivery_status

    INTO v_delivery_status

    FROM delivery

    WHERE delivery_id = v_delivery_id
    AND order_id = v_order_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Delivery does not belong to the specified order';

    END IF;


    -- Only pending deliveries can be modified

    IF v_delivery_status <> 'pending' THEN

        RAISE EXCEPTION
            'Delivery items can only be modified while delivery is pending';

    END IF;


    -- Retrieve and lock dress

    SELECT dress_status

    INTO v_dress_status

    FROM dress

    WHERE dress_id = v_dress_id
    AND order_id = v_order_id

    FOR UPDATE;

    IF NOT FOUND THEN

        RAISE EXCEPTION
            'Dress does not belong to the specified order';

    END IF;


    -- Allow removal from pending deliveries

    IF TG_OP = 'DELETE' THEN

        RETURN OLD;

    END IF;


    -- Prevent scheduling cancelled orders

    IF v_order_status = 'cancelled' THEN

        RAISE EXCEPTION
            'Cannot schedule delivery items for cancelled orders';

    END IF;


    -- Prevent shipping cancelled dresses

    IF v_dress_status = 'cancelled' THEN

        RAISE EXCEPTION
            'Cancelled dresses cannot be assigned to deliveries';

    END IF;


    -- Prevent duplicate shipments

    IF EXISTS (
        SELECT 1

        FROM delivery_item di

        JOIN delivery dl
            ON di.delivery_id = dl.delivery_id

        WHERE di.dress_id = v_dress_id

        AND dl.delivery_status IN (
            'pending',
            'ready',
            'dispatched',
            'delivered'
        )
    ) THEN

        RAISE EXCEPTION
            'Dress is already assigned to an active or successful delivery';

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_validate_delivery_item

BEFORE INSERT OR UPDATE OR DELETE

ON delivery_item

FOR EACH ROW

EXECUTE FUNCTION fn_validate_delivery_item();


CREATE OR REPLACE FUNCTION fn_audit_changes()
RETURNS TRIGGER

LANGUAGE plpgsql

AS $$
DECLARE

    v_user_id INTEGER;
    v_user_setting TEXT;

    v_old_data JSONB;
    v_new_data JSONB;
    v_record_data JSONB;

    v_record_id JSONB := '{}'::JSONB;

    v_key TEXT;

BEGIN

    -- Retrieve application user context

    v_user_setting :=
        current_setting('app.user_id', TRUE);

    IF NULLIF(v_user_setting, '') IS NOT NULL THEN

        v_user_id := v_user_setting::INTEGER;

    END IF;


    -- Capture affected record

    IF TG_OP = 'INSERT' THEN

        v_new_data := to_jsonb(NEW);
        v_record_data := v_new_data;

    ELSIF TG_OP = 'UPDATE' THEN

        v_old_data := to_jsonb(OLD);
        v_new_data := to_jsonb(NEW);

        -- Ignore updates that change nothing

        IF v_old_data = v_new_data THEN

            RETURN NEW;

        END IF;

        v_record_data := v_new_data;

    ELSIF TG_OP = 'DELETE' THEN

        v_old_data := to_jsonb(OLD);
        v_record_data := v_old_data;

    END IF;


    -- Construct primary key as a JSON object

    FOREACH v_key IN ARRAY TG_ARGV LOOP

        IF NOT (v_record_data ? v_key) THEN

            RAISE EXCEPTION
                'Invalid audit key % for table %',
                v_key,
                TG_TABLE_NAME;

        END IF;


        v_record_id := v_record_id ||
            jsonb_build_object(
                v_key,
                v_record_data -> v_key
            );

    END LOOP;


    -- Remove sensitive authentication information

    IF TG_TABLE_NAME = 'app_user' THEN

        v_old_data :=
            v_old_data - 'password_hash';

        v_new_data :=
            v_new_data - 'password_hash';

    END IF;


    -- Record audit entry

    INSERT INTO audit_log (
        user_id,
        table_name,
        record_id,
        action,
        old_data,
        new_data,
        changed_at
    )
    VALUES (
        v_user_id,
        TG_TABLE_NAME,
        v_record_id,
        TG_OP,
        v_old_data,
        v_new_data,
        clock_timestamp()
    );


    IF TG_OP = 'DELETE' THEN

        RETURN OLD;

    END IF;


    RETURN NEW;

END;
$$;


CREATE TRIGGER trg_audit_customer_order
AFTER INSERT OR UPDATE OR DELETE
ON customer_order
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('order_id');


CREATE TRIGGER trg_audit_dress
AFTER INSERT OR UPDATE OR DELETE
ON dress
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('dress_id');


CREATE TRIGGER trg_audit_dress_measurement
AFTER INSERT OR UPDATE OR DELETE
ON dress_measurement
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('dress_id');


CREATE TRIGGER trg_audit_payment
AFTER INSERT OR UPDATE OR DELETE
ON payment
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('payment_id');


CREATE TRIGGER trg_audit_size_chart
AFTER INSERT OR UPDATE OR DELETE
ON size_chart
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('size_chart_id');


CREATE TRIGGER trg_audit_size_chart_size
AFTER INSERT OR UPDATE OR DELETE
ON size_chart_size
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('size_chart_size_id');


CREATE TRIGGER trg_audit_production_stage
AFTER INSERT OR UPDATE OR DELETE
ON dress_production_stage
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('dress_stage_id');


CREATE TRIGGER trg_audit_production_assignment
AFTER INSERT OR UPDATE OR DELETE
ON production_assignment
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('assignment_id');


CREATE TRIGGER trg_audit_employee_compensation
AFTER INSERT OR UPDATE OR DELETE
ON employee_compensation
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('compensation_id');


CREATE TRIGGER trg_audit_employee_attendance
AFTER INSERT OR UPDATE OR DELETE
ON employee_attendance
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('attendance_id');


CREATE TRIGGER trg_audit_employee_payroll
AFTER INSERT OR UPDATE OR DELETE
ON employee_payroll
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('payroll_id');


CREATE TRIGGER trg_audit_inventory_transaction
AFTER INSERT OR UPDATE OR DELETE
ON inventory_transaction
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('transaction_id');


CREATE TRIGGER trg_audit_delivery
AFTER INSERT OR UPDATE OR DELETE
ON delivery
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('delivery_id');


CREATE TRIGGER trg_audit_delivery_item
AFTER INSERT OR UPDATE OR DELETE
ON delivery_item
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes(
    'delivery_id',
    'dress_id'
);


CREATE TRIGGER trg_audit_app_user
AFTER INSERT OR UPDATE OR DELETE
ON app_user
FOR EACH ROW
EXECUTE FUNCTION fn_audit_changes('user_id');

-- #####################################################
-- PART 6: seed.sql
-- #####################################################

-- =====================================================
-- INITIAL SYSTEM DATA
-- Run after schema, views, functions, procedures and triggers.
-- =====================================================
BEGIN;

INSERT INTO size_chart (chart_name, is_standard)
SELECT 'Studio Standard', TRUE
WHERE NOT EXISTS (SELECT 1 FROM size_chart WHERE is_standard = TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO size_chart_size (size_chart_id, size_label, measurements)
SELECT sc.size_chart_id, sizes.size_label, '{}'::jsonb
FROM size_chart sc
CROSS JOIN (VALUES ('XS'), ('S'), ('M'), ('L'), ('XL')) AS sizes(size_label)
WHERE sc.is_standard = TRUE
ON CONFLICT (size_chart_id, size_label) DO NOTHING;

-- Suggested production catalogue. Stages are selected per dress;
-- display order is not a mandatory workflow or dependency rule.
-- Expected durations are intentionally left unspecified.
INSERT INTO production_stage (stage_name, description, display_order)
VALUES
    ('Design Approval', 'Confirm garment design and requirements', 10),
    ('Fabric Preparation', 'Prepare required fabric and materials', 20),
    ('Pattern Making', 'Prepare garment patterns', 30),
    ('Cutting', 'Cut fabric according to garment requirements', 40),
    ('Tracing', 'Transfer design markings to fabric', 50),
    ('Hand Embellishment', 'Perform hand embellishment where required', 60),
    ('Embroidery', 'Perform embroidery where required', 70),
    ('Master Inspection', 'Inspect work before stitching', 80),
    ('Stitching', 'Assemble garment components', 90),
    ('Finishing', 'Complete garment finishing', 100),
    ('Quality Control', 'Inspect completed garment', 110),
    ('Final Delivery Inspection', 'Check garment before handover or dispatch', 120)
ON CONFLICT (stage_name) DO NOTHING;

COMMIT;


-- #####################################################
-- PART 7: demo_data.sql
-- #####################################################

-- =====================================================
-- DEMO DATA (optional)
-- Run once, after seed.sql, on an otherwise empty database.
--
-- Orders, stock, production, payroll and deliveries are created by calling
-- the stored procedures, so every trigger and constraint applies here too.
-- Dates are relative to today, so the demo never looks stale.
-- =====================================================

BEGIN;

SET LOCAL timezone = 'Asia/Karachi';

-- -----------------------------------------------------
-- Size charts and catalogue
-- -----------------------------------------------------

UPDATE size_chart_size scs
SET measurements = v.measurements::jsonb
FROM size_chart sc,
    (VALUES
        ('XS', '{"chest": 32, "waist": 26, "hip": 35, "shoulder": 13,   "sleeveLength": 21,   "shirtLength": 44}'),
        ('S',  '{"chest": 34, "waist": 28, "hip": 37, "shoulder": 13.5, "sleeveLength": 21.5, "shirtLength": 45}'),
        ('M',  '{"chest": 36, "waist": 30, "hip": 39, "shoulder": 14,   "sleeveLength": 22,   "shirtLength": 46}'),
        ('L',  '{"chest": 39, "waist": 33, "hip": 42, "shoulder": 14.5, "sleeveLength": 22.5, "shirtLength": 47}'),
        ('XL', '{"chest": 42, "waist": 36, "hip": 45, "shoulder": 15,   "sleeveLength": 23,   "shirtLength": 48}')
    ) AS v(size_label, measurements)
WHERE sc.size_chart_id = scs.size_chart_id
  AND sc.is_standard
  AND scs.size_label = v.size_label
  AND scs.measurements = '{}'::jsonb;

INSERT INTO size_chart (chart_name) VALUES ('Bridal Long Shirt');

INSERT INTO size_chart_size (size_chart_id, size_label, measurements)
SELECT size_chart_id, v.size_label, v.measurements::jsonb
FROM size_chart,
    (VALUES
        ('S', '{"chest": 34.5, "waist": 28.5, "hip": 38, "shoulder": 13.5, "sleeveLength": 23, "shirtLength": 54}'),
        ('M', '{"chest": 36.5, "waist": 30.5, "hip": 40, "shoulder": 14,   "sleeveLength": 23, "shirtLength": 55}'),
        ('L', '{"chest": 39.5, "waist": 33.5, "hip": 43, "shoulder": 14.5, "sleeveLength": 24, "shirtLength": 56}')
    ) AS v(size_label, measurements)
WHERE chart_name = 'Bridal Long Shirt';

INSERT INTO collection (collection_name, launch_date, description) VALUES
    ('Winter Formals', CURRENT_DATE - 45, 'Silk and velvet formal wear'),
    ('Bridal Edit', CURRENT_DATE - 90, 'Hand-embellished bridal pieces'),
    ('Luxury Pret', CURRENT_DATE + 30, 'Ready-to-wear for the new year');

INSERT INTO article (collection_id, size_chart_id, article_name, sku, description, base_price)
SELECT c.collection_id, sc.size_chart_id, v.article_name, v.sku, v.description, v.base_price
FROM (VALUES
    ('Winter Formals', 'Studio Standard',   'Ivory Silk Shirt',     'WF-001', 'Embroidered raw silk',            60000),
    ('Winter Formals', 'Studio Standard',   'Emerald Velvet Kaftan','WF-002', 'Velvet with zardozi neckline',    85000),
    ('Bridal Edit',    'Bridal Long Shirt', 'Crimson Bridal Shirt', 'BE-001', 'Full hand embellishment',        320000),
    ('Bridal Edit',    'Bridal Long Shirt', 'Pearl Nikkah Shirt',   'BE-002', 'Pearl and sequin work',          210000),
    ('Luxury Pret',    'Studio Standard',   'Sage Organza Kurta',   'LP-001', 'Light organza with tonal thread', 28000)
) AS v(collection_name, chart_name, article_name, sku, description, base_price)
JOIN collection c USING (collection_name)
JOIN size_chart sc USING (chart_name);

-- -----------------------------------------------------
-- Customers, wearers and measurement history
-- -----------------------------------------------------

INSERT INTO customer (full_name, phone, email, address) VALUES
    ('Ayesha Siddiqui', '0300-0000101', 'ayesha@example.com', 'Clifton Block 5, Karachi'),
    ('Maham Qureshi',   '0300-0000102', 'maham@example.com',  'Gulberg III, Lahore'),
    ('Zara Haider',     '0300-0000103', NULL,                 'DHA Phase 6, Karachi'),
    ('Nida Farooq',     '0300-0000104', 'nida@example.com',   'F-7/2, Islamabad'),
    ('Sana Mirza',      '0300-0000105', 'sana@example.com',   NULL);

INSERT INTO wearer (full_name, notes) VALUES
    ('Ayesha Siddiqui', NULL),
    ('Hira Siddiqui',   'Sister of Ayesha; prefers loose sleeves'),
    ('Maham Qureshi',   NULL),
    ('Zara Haider',     'Wears heels: add 1 inch to lengths'),
    ('Nida Farooq',     NULL);

INSERT INTO measurement (
    wearer_id, measurement_date, chest, waist, hip,
    shoulder, sleeve_length, shirt_length, notes
)
SELECT w.wearer_id, CURRENT_DATE - v.days_ago, v.chest, v.waist, v.hip,
       v.shoulder, v.sleeve, v.length, v.notes
FROM (VALUES
    ('Ayesha Siddiqui', 200, 35.0, 29.0, 38.0, 14.0, 22.0, 46.0, 'First visit'),
    ('Ayesha Siddiqui',  20, 36.0, 30.0, 38.5, 14.0, 22.0, 46.0, 'Re-measured for winter order'),
    ('Hira Siddiqui',    20, 33.5, 27.0, 36.0, 13.5, 21.5, 45.0, NULL),
    ('Maham Qureshi',    25, 37.0, 31.0, 40.0, 14.5, 22.5, 55.0, 'Bridal fitting'),
    ('Zara Haider',      12, 34.0, 28.0, 37.0, 13.5, 22.0, 46.0, NULL)
) AS v(full_name, days_ago, chest, waist, hip, shoulder, sleeve, length, notes)
JOIN wearer w USING (full_name);

-- -----------------------------------------------------
-- Employees, pay agreements and attendance
-- -----------------------------------------------------

INSERT INTO employee (full_name, phone, address, job_title, compensation_type, hire_date) VALUES
    ('Ahmed Khan',   '0300-0000201', 'Korangi, Karachi', 'Master Cutter',       'wage',       CURRENT_DATE - 700),
    ('Bilal Ali',    '0300-0000202', 'Landhi, Karachi',  'Tailor',              'piece_rate', CURRENT_DATE - 400),
    ('Rashid Ansari','0300-0000203', 'Orangi, Karachi',  'Embroidery Artisan',  'piece_rate', CURRENT_DATE - 300),
    ('Farah Naz',    '0300-0000204', 'Malir, Karachi',   'Quality Controller',  'wage',       CURRENT_DATE - 250),
    ('Imran Sheikh', '0300-0000205', 'Saddar, Karachi',  'Finishing Assistant', 'wage',       CURRENT_DATE - 120);

-- Ahmed had a raise 60 days ago: two agreements, no overlap.
INSERT INTO employee_compensation (
    employee_id, weekly_wage, overtime_hourly_rate, effective_from, effective_to, notes
)
SELECT employee_id, 10000, 250, hire_date, CURRENT_DATE - 61, 'Joining terms'
FROM employee WHERE full_name = 'Ahmed Khan';

INSERT INTO employee_compensation (
    employee_id, weekly_wage, overtime_hourly_rate, effective_from, notes
)
SELECT e.employee_id, v.wage, v.overtime, COALESCE(CURRENT_DATE - v.days_ago, e.hire_date), v.notes
FROM (VALUES
    ('Ahmed Khan',   12000, 300, 60,   'Annual increment'),
    ('Farah Naz',    11000, 280, NULL, 'Joining terms'),
    ('Imran Sheikh',  8500, 200, NULL, 'Joining terms')
) AS v(full_name, wage, overtime, days_ago, notes)
JOIN employee e USING (full_name);

-- Monday to Saturday for the last two full weeks and this week so far.
-- Work after 20:00 counts as overtime (see v_employee_attendance_summary).
INSERT INTO employee_attendance (
    employee_id, attendance_date, attendance_status, check_in, check_out, notes
)
SELECT
    e.employee_id,
    day::date,
    CASE WHEN on_leave THEN 'leave' ELSE 'present' END,
    CASE WHEN on_leave THEN NULL ELSE day + TIME '10:00' END,
    CASE
        WHEN on_leave THEN NULL
        WHEN e.full_name = 'Ahmed Khan' AND EXTRACT(ISODOW FROM day) IN (2, 4)
            THEN day + TIME '21:45'
        WHEN e.full_name = 'Imran Sheikh' AND EXTRACT(ISODOW FROM day) = 5
            THEN day + TIME '22:00'
        ELSE day + TIME '19:00'
    END,
    CASE WHEN on_leave THEN 'Family event' END
FROM employee e
CROSS JOIN GENERATE_SERIES(
    DATE_TRUNC('week', CURRENT_DATE::timestamp) - INTERVAL '14 days',
    CURRENT_DATE::timestamp - INTERVAL '1 day',
    INTERVAL '1 day'
) AS day
CROSS JOIN LATERAL (
    SELECT e.full_name = 'Farah Naz'
       AND day = DATE_TRUNC('week', CURRENT_DATE::timestamp) - INTERVAL '5 days' AS on_leave
) AS leave_day
WHERE EXTRACT(ISODOW FROM day) <> 7;

-- -----------------------------------------------------
-- Suppliers, materials and stock
-- -----------------------------------------------------

INSERT INTO supplier (supplier_name, contact_person, phone, email, address) VALUES
    ('Resham Gali Silks', 'Kashif Memon',  '0300-0000301', 'silks@example.com', 'Resham Gali, Karachi'),
    ('Zari House',        'Tariq Hussain', '0300-0000302', NULL,                'Bolton Market, Karachi'),
    ('Lahore Trims Co.',  'Adeel Butt',    '0300-0000303', 'trims@example.com', 'Azam Cloth Market, Lahore');

INSERT INTO material (material_name, material_code, category, colour, unit_of_measure, reorder_level) VALUES
    ('Raw Silk',        'FAB-001', 'Fabric',        'Ivory',   'metre', 10),
    ('Velvet',          'FAB-002', 'Fabric',        'Emerald', 'metre',  8),
    ('Organza',         'FAB-003', 'Fabric',        'Crimson', 'metre', 12),
    ('Zari Thread',     'EMB-001', 'Embellishment', 'Gold',    'spool', 15),
    ('Freshwater Pearls','EMB-002','Embellishment', 'White',   'piece', 500),
    ('Covered Buttons', 'TRM-001', 'Trim',          'Ivory',   'piece', 50);

DO $$
DECLARE
    m RECORD;
    v_silk INTEGER;
    v_supplier INTEGER;
BEGIN
    FOR m IN
        SELECT mat.material_id, v.*
        FROM (VALUES
            ('FAB-001', 30,  2200), ('FAB-002', 22, 3100), ('FAB-003', 40, 1400),
            ('EMB-001', 24,   650), ('EMB-002', 900,  35), ('TRM-001', 60,   20)
        ) AS v(material_code, quantity, unit_cost)
        JOIN material mat USING (material_code)
    LOOP
        CALL sp_record_inventory_transaction(
            m.material_id, 'opening_stock', m.quantity,
            NULL, NULL, m.unit_cost, 'OPENING', 'Opening balance');
    END LOOP;

    SELECT material_id INTO v_silk FROM material WHERE material_code = 'FAB-001';
    SELECT supplier_id INTO v_supplier FROM supplier WHERE supplier_name = 'Resham Gali Silks';

    CALL sp_record_inventory_transaction(
        v_silk, 'purchase', 15, v_supplier, NULL, 2300, 'INV-1042', 'Restock for winter orders');
END $$;

-- -----------------------------------------------------
-- Orders at every point of their life
-- -----------------------------------------------------

-- Helpers for this script only; pg_temp disappears with the session.
CREATE FUNCTION pg_temp.new_order(p_customer TEXT, p_days_ago INT, p_due_in INT, p_notes TEXT)
RETURNS INTEGER LANGUAGE sql AS $$
    INSERT INTO customer_order (customer_id, order_date, required_date, notes)
    SELECT customer_id, NOW() - make_interval(days => p_days_ago), CURRENT_DATE + p_due_in, p_notes
    FROM customer WHERE full_name = p_customer
    RETURNING order_id;
$$;

CREATE FUNCTION pg_temp.standard_dress(
    p_order INT, p_wearer TEXT, p_sku TEXT, p_size TEXT, p_price NUMERIC)
RETURNS INTEGER LANGUAGE sql AS $$
    INSERT INTO dress (order_id, wearer_id, article_id, size_chart_size_id, dress_name, sizing_type, agreed_price)
    SELECT p_order, w.wearer_id, a.article_id, s.size_chart_size_id, a.article_name, 'standard', p_price
    FROM wearer w, article a
    JOIN size_chart_size s ON s.size_chart_id = a.size_chart_id AND s.size_label = p_size
    WHERE w.full_name = p_wearer AND a.sku = p_sku
    RETURNING dress_id;
$$;

-- Custom sizing, based on the wearer's latest body measurement.
CREATE FUNCTION pg_temp.custom_dress(
    p_order INT, p_wearer TEXT, p_name TEXT, p_price NUMERIC, p_notes TEXT)
RETURNS INTEGER LANGUAGE plpgsql AS $$
DECLARE
    v_dress INTEGER;
    v_body measurement%ROWTYPE;
BEGIN
    SELECT m.* INTO v_body
    FROM measurement m JOIN wearer w USING (wearer_id)
    WHERE w.full_name = p_wearer
    ORDER BY m.measurement_date DESC LIMIT 1;

    INSERT INTO dress (order_id, wearer_id, measurement_id, dress_name, sizing_type, agreed_price, design_notes)
    VALUES (p_order, v_body.wearer_id, v_body.measurement_id, p_name, 'custom', p_price, p_notes)
    RETURNING dress_id INTO v_dress;

    INSERT INTO dress_measurement (dress_id, measurements)
    VALUES (v_dress, jsonb_build_object(
        'chest', v_body.chest + 1.5, 'waist', v_body.waist + 1.5, 'hip', v_body.hip + 2,
        'shoulder', v_body.shoulder, 'sleeveLength', v_body.sleeve_length,
        'shirtLength', v_body.shirt_length));

    RETURN v_dress;
END $$;

CREATE FUNCTION pg_temp.schedule(p_dress INT, p_stages TEXT[], p_first_due INT)
RETURNS VOID LANGUAGE sql AS $$
    INSERT INTO dress_production_stage (dress_id, stage_id, scheduled_start, due_at)
    SELECT p_dress, ps.stage_id,
           (CURRENT_DATE + p_first_due + (t.n::int - 1) * 2) + TIME '10:00',
           (CURRENT_DATE + p_first_due + (t.n::int - 1) * 2 + 1) + TIME '18:00'
    FROM UNNEST(p_stages) WITH ORDINALITY AS t(stage_name, n)
    JOIN production_stage ps USING (stage_name)
    ORDER BY t.n;
$$;

-- Start the stage, assign one employee, log one session.
-- p_outcome: 'completed', 'failed', or 'open' to leave the work running.
CREATE FUNCTION pg_temp.work(
    p_dress INT, p_stage TEXT, p_employee TEXT, p_piece NUMERIC, p_outcome TEXT, p_notes TEXT DEFAULT NULL)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
    v_stage INTEGER;
    v_assignment INTEGER;
BEGIN
    SELECT dps.dress_stage_id INTO v_stage
    FROM dress_production_stage dps JOIN production_stage ps USING (stage_id)
    WHERE dps.dress_id = p_dress AND ps.stage_name = p_stage AND dps.stage_status = 'pending'
    ORDER BY dps.dress_stage_id LIMIT 1;

    UPDATE dress_production_stage SET stage_status = 'in_progress' WHERE dress_stage_id = v_stage;

    INSERT INTO production_assignment (dress_stage_id, employee_id, compensation_type, agreed_piece_payment)
    SELECT v_stage, employee_id, compensation_type, p_piece
    FROM employee WHERE full_name = p_employee
    RETURNING assignment_id INTO v_assignment;

    UPDATE production_assignment SET assignment_status = 'in_progress' WHERE assignment_id = v_assignment;
    INSERT INTO employee_work_session (assignment_id) VALUES (v_assignment);

    IF p_outcome = 'open' THEN RETURN; END IF;

    PERFORM pg_sleep(0.002);
    UPDATE employee_work_session SET ended_at = clock_timestamp() WHERE assignment_id = v_assignment;
    UPDATE production_assignment SET assignment_status = 'completed' WHERE assignment_id = v_assignment;

    IF p_outcome = 'failed' THEN
        UPDATE dress_production_stage SET stage_status = 'failed', notes = p_notes WHERE dress_stage_id = v_stage;
    ELSE
        CALL sp_complete_production_stage(v_stage);
    END IF;
END $$;

CREATE FUNCTION pg_temp.consume(p_code TEXT, p_dress INT, p_quantity NUMERIC)
RETURNS VOID LANGUAGE plpgsql AS $$
DECLARE
    v_material INTEGER;
    v_cost NUMERIC;
BEGIN
    SELECT m.material_id, it.unit_cost INTO v_material, v_cost
    FROM material m JOIN inventory_transaction it USING (material_id)
    WHERE m.material_code = p_code AND it.transaction_type = 'opening_stock';

    CALL sp_record_inventory_transaction(
        v_material, 'consumption', p_quantity, NULL, p_dress, v_cost, NULL, 'Issued to production');
END $$;

DO $$
DECLARE
    v_order INTEGER;
    v_dress INTEGER;
    v_second INTEGER;
    v_delivery INTEGER;
BEGIN
    -- 1. Completed and delivered by courier, fully paid.
    v_order := pg_temp.new_order('Maham Qureshi', 25, -3, 'Nikkah on the weekend');
    v_dress := pg_temp.custom_dress(v_order, 'Maham Qureshi', 'Pearl Nikkah Shirt', 210000, 'Pearl border on dupatta');
    CALL sp_confirm_order(v_order);
    INSERT INTO payment (order_id, amount, payment_date, payment_method, transaction_reference, notes) VALUES
        (v_order, 105000, NOW() - INTERVAL '25 days', 'bank_transfer', 'TRX-88101', '50% advance'),
        (v_order, 106500, NOW() - INTERVAL '4 days',  'bank_transfer', 'TRX-88197', 'Balance with delivery');
    PERFORM pg_temp.schedule(v_dress, ARRAY['Cutting','Hand Embellishment','Stitching','Quality Control'], -18);
    CALL sp_start_production(v_dress);
    PERFORM pg_temp.consume('FAB-001', v_dress, 5);
    PERFORM pg_temp.consume('EMB-002', v_dress, 450);
    PERFORM pg_temp.work(v_dress, 'Cutting', 'Ahmed Khan', NULL, 'completed');
    PERFORM pg_temp.work(v_dress, 'Hand Embellishment', 'Rashid Ansari', 18000, 'completed');
    PERFORM pg_temp.work(v_dress, 'Stitching', 'Bilal Ali', 6500, 'completed');
    PERFORM pg_temp.work(v_dress, 'Quality Control', 'Farah Naz', NULL, 'completed');
    INSERT INTO delivery (order_id, delivery_method, recipient_name, recipient_phone, delivery_address, delivery_charge, scheduled_date)
    VALUES (v_order, 'domestic', 'Maham Qureshi', '0300-0000102', 'Gulberg III, Lahore', 1500, CURRENT_DATE - 4)
    RETURNING delivery_id INTO v_delivery;
    INSERT INTO delivery_item VALUES (v_delivery, v_dress, v_order);
    UPDATE delivery SET delivery_status = 'ready' WHERE delivery_id = v_delivery;
    UPDATE delivery SET delivery_status = 'dispatched', courier_name = 'TCS', tracking_number = 'TCS-DEMO-001', courier_cost = 1100
    WHERE delivery_id = v_delivery;
    UPDATE delivery SET delivery_status = 'delivered' WHERE delivery_id = v_delivery;

    -- 2. Completed, waiting to be collected, balance outstanding.
    v_order := pg_temp.new_order('Zara Haider', 16, 2, NULL);
    v_dress := pg_temp.standard_dress(v_order, 'Zara Haider', 'WF-002', 'S', 85000);
    CALL sp_confirm_order(v_order);
    INSERT INTO payment (order_id, amount, payment_date, payment_method, notes)
    VALUES (v_order, 63750, NOW() - INTERVAL '16 days', 'card', '75% advance');
    PERFORM pg_temp.schedule(v_dress, ARRAY['Cutting','Stitching','Quality Control'], -12);
    CALL sp_start_production(v_dress);
    PERFORM pg_temp.consume('FAB-002', v_dress, 4.5);
    PERFORM pg_temp.work(v_dress, 'Cutting', 'Ahmed Khan', NULL, 'completed');
    PERFORM pg_temp.work(v_dress, 'Stitching', 'Bilal Ali', 4500, 'completed');
    PERFORM pg_temp.work(v_dress, 'Quality Control', 'Farah Naz', NULL, 'completed');
    INSERT INTO delivery (order_id, delivery_method, recipient_name, recipient_phone, scheduled_date)
    VALUES (v_order, 'pickup', 'Zara Haider', '0300-0000103', CURRENT_DATE + 1)
    RETURNING delivery_id INTO v_delivery;
    INSERT INTO delivery_item VALUES (v_delivery, v_dress, v_order);
    UPDATE delivery SET delivery_status = 'ready' WHERE delivery_id = v_delivery;
END $$;

-- The triggers stamp real clock times, so the work above took milliseconds
-- today. Move that finished history into last week, with believable hours.
-- This is the only place the validation triggers are switched off.
ALTER TABLE dress_production_stage DISABLE TRIGGER USER;
ALTER TABLE production_assignment DISABLE TRIGGER USER;
ALTER TABLE employee_work_session DISABLE TRIGGER USER;

WITH history AS (
    SELECT
        dps.dress_stage_id,
        ps.stage_name,
        -- One stage a day from Monday; the second dress runs two days behind,
        -- so nobody has overlapping sessions.
        ROW_NUMBER() OVER (PARTITION BY dps.dress_id ORDER BY dps.dress_stage_id) - 1
        + 2 * (DENSE_RANK() OVER (ORDER BY dps.dress_id) - 1) AS day_offset
    FROM dress_production_stage dps
    JOIN production_stage ps USING (stage_id)
    WHERE dps.stage_status = 'completed'
), timed AS (
    SELECT
        dress_stage_id,
        (DATE_TRUNC('week', CURRENT_DATE::timestamp) - INTERVAL '7 days'
            + make_interval(days => day_offset::int) + TIME '11:00')
            AT TIME ZONE 'Asia/Karachi' AS began,
        CASE stage_name
            WHEN 'Cutting' THEN INTERVAL '3 hours'
            WHEN 'Hand Embellishment' THEN INTERVAL '7 hours 30 minutes'
            WHEN 'Stitching' THEN INTERVAL '6 hours 15 minutes'
            ELSE INTERVAL '1 hour 20 minutes'
        END AS worked
    FROM history
), moved_stages AS (
    UPDATE dress_production_stage s SET started_at = t.began, completed_at = t.began + t.worked + INTERVAL '10 minutes'
    FROM timed t WHERE s.dress_stage_id = t.dress_stage_id
), moved_assignments AS (
    UPDATE production_assignment a SET assigned_at = t.began, completed_at = t.began + t.worked + INTERVAL '5 minutes'
    FROM timed t WHERE a.dress_stage_id = t.dress_stage_id
)
UPDATE employee_work_session ws SET started_at = t.began, ended_at = t.began + t.worked
FROM production_assignment a JOIN timed t USING (dress_stage_id)
WHERE ws.assignment_id = a.assignment_id;

ALTER TABLE dress_production_stage ENABLE TRIGGER USER;
ALTER TABLE production_assignment ENABLE TRIGGER USER;
ALTER TABLE employee_work_session ENABLE TRIGGER USER;

DO $$
DECLARE
    v_order INTEGER;
    v_dress INTEGER;
    v_second INTEGER;
BEGIN
    -- 3. In production: one dress being stitched, one that failed QC.
    v_order := pg_temp.new_order('Ayesha Siddiqui', 9, 12, 'Two sisters, same event');
    v_dress := pg_temp.custom_dress(v_order, 'Ayesha Siddiqui', 'Ivory Formal Shirt', 72000, 'Boat neck, covered buttons');
    v_second := pg_temp.standard_dress(v_order, 'Hira Siddiqui', 'WF-001', 'S', 60000);
    CALL sp_confirm_order(v_order);
    INSERT INTO payment (order_id, amount, payment_date, payment_method, transaction_reference, notes)
    VALUES (v_order, 66000, NOW() - INTERVAL '9 days', 'bank_transfer', 'TRX-88133', '50% advance');

    PERFORM pg_temp.schedule(v_dress, ARRAY['Cutting','Stitching','Finishing','Quality Control'], -2);
    CALL sp_start_production(v_dress);
    PERFORM pg_temp.consume('FAB-001', v_dress, 4);
    PERFORM pg_temp.consume('TRM-001', v_dress, 14);
    PERFORM pg_temp.work(v_dress, 'Cutting', 'Ahmed Khan', NULL, 'completed');
    PERFORM pg_temp.work(v_dress, 'Stitching', 'Bilal Ali', 5000, 'open');

    PERFORM pg_temp.schedule(v_second, ARRAY['Cutting','Embroidery','Quality Control'], -4);
    CALL sp_start_production(v_second);
    PERFORM pg_temp.consume('EMB-001', v_second, 12);
    PERFORM pg_temp.work(v_second, 'Cutting', 'Ahmed Khan', NULL, 'completed');
    PERFORM pg_temp.work(v_second, 'Embroidery', 'Rashid Ansari', 7000, 'completed');
    PERFORM pg_temp.work(v_second, 'Quality Control', 'Farah Naz', NULL, 'failed', 'Loose threads on left sleeve');

    -- 4. Confirmed, waiting for stages to be scheduled.
    v_order := pg_temp.new_order('Nida Farooq', 3, 35, 'Baraat outfit');
    PERFORM pg_temp.standard_dress(v_order, 'Nida Farooq', 'BE-001', 'M', 320000);
    CALL sp_confirm_order(v_order);
    INSERT INTO payment (order_id, amount, payment_date, payment_method, transaction_reference, notes)
    VALUES (v_order, 160000, NOW() - INTERVAL '3 days', 'bank_transfer', 'TRX-88160', '50% advance');

    -- 5. Draft: ready to be confirmed during the demo.
    v_order := pg_temp.new_order('Sana Mirza', 0, 20, 'Waiting for fabric choice');
    PERFORM pg_temp.standard_dress(v_order, 'Zara Haider', 'LP-001', 'M', 28000);

    -- 6. Cancelled before production.
    v_order := pg_temp.new_order('Zara Haider', 6, 15, NULL);
    PERFORM pg_temp.standard_dress(v_order, 'Zara Haider', 'WF-001', 'M', 60000);
    CALL sp_cancel_order(v_order, 'Customer changed the event date');
END $$;

-- -----------------------------------------------------
-- Payroll: two weeks ago paid, one record approved. Last week is left for
-- the demo: "Generate payroll" will pick up overtime and piece earnings.
-- -----------------------------------------------------

DO $$
DECLARE
    v_start DATE := DATE_TRUNC('week', CURRENT_DATE::timestamp)::date - 14;
    v_payroll RECORD;
BEGIN
    CALL sp_generate_all_weekly_payroll(v_start, v_start + 6);

    FOR v_payroll IN SELECT ep.payroll_id, e.full_name FROM employee_payroll ep JOIN employee e USING (employee_id) LOOP
        CALL sp_update_payroll_status(v_payroll.payroll_id, 'approved');
        IF v_payroll.full_name <> 'Imran Sheikh' THEN
            CALL sp_update_payroll_status(v_payroll.payroll_id, 'paid', 'Cash');
        END IF;
    END LOOP;
END $$;

COMMIT;


-- #####################################################
-- PART 8: demo logins, one for each role
-- Fictional accounts for local use only. Password: StudioDemo2026
-- The value below is its bcrypt hash.
-- #####################################################

INSERT INTO app_user (full_name, email, role, password_hash, employee_id)
SELECT u.full_name, u.email, u.role, '$2b$12$OLnCQX7kfropjQjAVRzBqeJm3I42orV1ATp4is/eJ1UTklpTH0oMG', e.employee_id
FROM (VALUES
    ('Studio Admin',    'admin@studio.test',      'admin'),
    ('Studio Manager',  'manager@studio.test',    'manager'),
    ('Sales Desk',      'sales@studio.test',      'sales'),
    ('Ahmed Khan',      'production@studio.test', 'production'),
    ('Store Keeper',    'inventory@studio.test',  'inventory'),
    ('Accounts Office', 'accounts@studio.test',   'accounts')
) AS u(full_name, email, role)
LEFT JOIN employee e
    ON e.full_name = u.full_name AND u.role = 'production';
