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