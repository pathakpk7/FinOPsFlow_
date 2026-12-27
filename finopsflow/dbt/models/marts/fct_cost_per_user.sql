WITH daily_billing AS (
    SELECT
        usage_date,
        SUM(cost) AS total_cost,
        SUM(credits) AS total_credits,
        COUNT(*) AS billing_record_count
    FROM {{ ref('stg_synthetic_billing') }}
    GROUP BY usage_date
)

SELECT
    b.usage_date,
    b.total_cost,
    b.total_credits,
    b.billing_record_count,
    d.daily_active_users,
    b.total_cost / NULLIF(d.daily_active_users, 0)
        AS cost_per_active_user
FROM daily_billing b
INNER JOIN {{ ref('fct_daily_active_users') }} d
    ON b.usage_date = d.activity_date