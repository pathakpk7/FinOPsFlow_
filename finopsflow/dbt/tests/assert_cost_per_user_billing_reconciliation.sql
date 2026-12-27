WITH expected AS (
    SELECT
        usage_date,
        COUNT(*) AS expected_records,
        SUM(cost) AS expected_cost,
        SUM(credits) AS expected_credits
    FROM {{ ref('stg_synthetic_billing') }}
    GROUP BY usage_date
)
SELECT
    e.usage_date
FROM expected e
LEFT JOIN {{ ref('fct_cost_per_user') }} m
    ON e.usage_date = m.usage_date
WHERE m.usage_date IS NULL
   OR e.expected_records <> m.billing_record_count
   OR ABS(e.expected_cost - m.total_cost) > 0.000001
   OR ABS(e.expected_credits - m.total_credits) > 0.000001
