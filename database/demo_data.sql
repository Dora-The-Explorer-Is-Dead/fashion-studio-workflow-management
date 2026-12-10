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
