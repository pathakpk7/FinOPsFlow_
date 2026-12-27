SELECT *
FROM {{ ref('fct_cost_per_user') }}
WHERE daily_active_users <= 0
   OR ABS(
       cost_per_active_user
       - total_cost / NULLIF(daily_active_users, 0)
   ) > 0.000001
