SELECT
    CAST(EventDate AS DATE) AS activity_date,
    CAST(DAU AS INTEGER) AS daily_active_users
FROM read_parquet(
    '/workspaces/FinOPsFlow_/datasets/application usage/application_usage_dau_daily.parquet'
)
