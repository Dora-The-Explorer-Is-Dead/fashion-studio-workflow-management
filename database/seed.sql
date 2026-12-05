-- =====================================================
-- INITIAL SYSTEM DATA
-- =====================================================

INSERT INTO size_chart (
    chart_name,
    is_standard
)
VALUES (
    'Studio Standard',
    TRUE
);


INSERT INTO size_chart_size (
    size_chart_id,
    size_label,
    measurements
)
SELECT
    sc.size_chart_id,
    sizes.size_label,
    '{}'::jsonb
FROM size_chart sc
CROSS JOIN (
    VALUES
        ('XS'),
        ('S'),
        ('M'),
        ('L'),
        ('XL')
) AS sizes(size_label)
WHERE sc.is_standard = TRUE;