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


