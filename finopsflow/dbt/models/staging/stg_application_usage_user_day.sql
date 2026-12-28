SELECT
    CAST(EventDate AS DATE) AS activity_date,
    CAST(UserID AS VARCHAR) AS user_id,
    CAST(ProductCount AS INTEGER) AS product_count,
    CAST(ProductsUsed AS VARCHAR) AS products_used
FROM read_parquet(
    '{{ env_var('FINOPSFLOW_DATA_DIR', 'datasets') }}/application usage/application_usage_user_day.parquet'
)
