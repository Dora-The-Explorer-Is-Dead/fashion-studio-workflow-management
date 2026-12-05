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

