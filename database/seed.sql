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
