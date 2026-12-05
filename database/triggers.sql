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