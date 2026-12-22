-- FinOpsFlow AWS CUR 2.0 cost queries (Member 4)
-- For tables loaded from datasets/aws-billing/*.parquet (AWS CUR column names).
-- The runner replaces target_table with the table name.
-- Run:  python finopsflow/olap/run_queries.py --table finopsflow_aws_cur_00001 --sql finopsflow/olap/sql/aws_cur_queries.sql

-- name: total_cost
SELECT
    COUNT(*)                                     AS line_items,
    ROUND(SUM(line_item_unblended_cost), 4)      AS unblended_cost,
    ROUND(SUM(line_item_net_unblended_cost), 4)  AS net_unblended_cost,
    ROUND(SUM(line_item_blended_cost), 4)        AS blended_cost,
    MIN(line_item_currency_code)                 AS currency
FROM target_table;

-- name: cost_by_line_item_type
SELECT
    line_item_line_item_type                     AS line_item_type,
    COUNT(*)                                     AS line_items,
    ROUND(SUM(line_item_unblended_cost), 4)      AS unblended_cost
FROM target_table
GROUP BY line_item_line_item_type
ORDER BY unblended_cost DESC;

-- name: cost_by_service
SELECT
    line_item_product_code                       AS service,
    COUNT(*)                                     AS line_items,
    ROUND(SUM(line_item_unblended_cost), 4)      AS unblended_cost
FROM target_table
GROUP BY line_item_product_code
ORDER BY unblended_cost DESC, line_items DESC
LIMIT 15;

-- name: cost_by_day
SELECT
    CAST(line_item_usage_start_date AS DATE)     AS usage_date,
    COUNT(*)                                     AS line_items,
    ROUND(SUM(line_item_unblended_cost), 4)      AS unblended_cost
FROM target_table
GROUP BY usage_date
ORDER BY usage_date;

-- name: cost_by_month
SELECT
    DATE_TRUNC('month', line_item_usage_start_date) AS month,
    ROUND(SUM(line_item_unblended_cost), 4)         AS unblended_cost,
    ROUND(SUM(line_item_net_unblended_cost), 4)     AS net_unblended_cost
FROM target_table
GROUP BY month
ORDER BY month;

-- name: cost_by_region
SELECT
    COALESCE(product_region_code, 'unknown')     AS region,
    COUNT(*)                                     AS line_items,
    ROUND(SUM(line_item_unblended_cost), 4)      AS unblended_cost
FROM target_table
GROUP BY region
ORDER BY unblended_cost DESC, line_items DESC;

-- name: top_usage_types
SELECT
    line_item_usage_type                         AS usage_type,
    ROUND(SUM(line_item_usage_amount), 4)        AS usage_amount,
    ROUND(SUM(line_item_unblended_cost), 4)      AS unblended_cost
FROM target_table
GROUP BY line_item_usage_type
ORDER BY unblended_cost DESC, usage_amount DESC
LIMIT 10;

-- name: data_quality_zero_and_negative_cost
SELECT
    SUM(CASE WHEN line_item_unblended_cost = 0   THEN 1 ELSE 0 END) AS zero_cost_rows,
    SUM(CASE WHEN line_item_unblended_cost < 0   THEN 1 ELSE 0 END) AS negative_cost_rows,
    SUM(CASE WHEN line_item_unblended_cost IS NULL THEN 1 ELSE 0 END) AS null_cost_rows,
    COUNT(*)                                                        AS total_rows
FROM target_table;