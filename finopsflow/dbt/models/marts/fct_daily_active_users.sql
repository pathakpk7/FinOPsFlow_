SELECT
    activity_date,
    daily_active_users
FROM {{ ref('stg_application_usage_dau_daily') }}
