SELECT
    charge_date,
    billing_currency
FROM {{ ref('fct_daily_cloud_cost') }}
GROUP BY charge_date, billing_currency
HAVING COUNT(*) > 1
