-- FinOpsFlow cost analysis queries (Member 4) - FOCUS 1.0 format
-- Uses EffectiveCost as the main cost measure (BilledCost shown alongside).
-- The runner replaces target_table with the table name.
-- Run:  python finopsflow/olap/run_queries.py --table focus_full --sql finopsflow/olap/sql/cost_analysis_queries.sql

-- name: total_cloud_expenditure
SELECT
    COUNT(*)                        AS line_items,
    ROUND(SUM(EffectiveCost), 2)    AS effective_cost,
    ROUND(SUM(BilledCost), 2)       AS billed_cost,
    ROUND(SUM(ListCost), 2)         AS list_cost,
    ROUND(SUM(ContractedCost), 2)   AS contracted_cost
FROM target_table;

-- name: monthly_cost_aggregation
SELECT
    DATE_TRUNC('month', ChargePeriodStart) AS month,
    COUNT(*)                               AS line_items,
    ROUND(SUM(EffectiveCost), 2)           AS effective_cost,
    ROUND(SUM(BilledCost), 2)              AS billed_cost
FROM target_table
GROUP BY month
ORDER BY month;

-- name: service_wise_cost_top15
SELECT
    ServiceName,
    ServiceCategory,
    COUNT(*)                     AS line_items,
    ROUND(SUM(EffectiveCost), 2) AS effective_cost
FROM target_table
GROUP BY ServiceName, ServiceCategory
ORDER BY effective_cost DESC
LIMIT 15;

-- name: resource_wise_cost_top15
-- Resource ids are case-insensitive in Azure, so group on the lower-cased id.
WITH top_resources AS (
    SELECT LOWER(ResourceId) AS rid, SUM(EffectiveCost) AS cost
    FROM target_table
    WHERE ResourceId IS NOT NULL
    GROUP BY LOWER(ResourceId)
    ORDER BY cost DESC, rid
    LIMIT 15
)
SELECT
    ANY_VALUE(t.ResourceId)                 AS ResourceId,
    ANY_VALUE(t.ResourceName)               AS ResourceName,
    ANY_VALUE(t.ProviderName)               AS ProviderName,
    ROUND(ANY_VALUE(top_resources.cost), 2) AS effective_cost
FROM target_table t
JOIN top_resources ON LOWER(t.ResourceId) = top_resources.rid
GROUP BY top_resources.rid
ORDER BY effective_cost DESC, top_resources.rid;

-- name: region_wise_cost_top15
SELECT
    COALESCE(RegionName, 'unknown') AS region,
    COUNT(*)                        AS line_items,
    ROUND(SUM(EffectiveCost), 2)    AS effective_cost
FROM target_table
GROUP BY region
ORDER BY effective_cost DESC
LIMIT 15;

-- name: provider_comparison
SELECT
    ProviderName,
    COUNT(*)                     AS line_items,
    ROUND(SUM(EffectiveCost), 2) AS effective_cost,
    ROUND(SUM(BilledCost), 2)    AS billed_cost,
    ROUND(100.0 * SUM(EffectiveCost) / SUM(SUM(EffectiveCost)) OVER (), 2) AS pct_of_total
FROM target_table
GROUP BY ProviderName
ORDER BY effective_cost DESC;

-- name: monthly_cost_by_provider
SELECT
    DATE_TRUNC('month', ChargePeriodStart) AS month,
    ProviderName,
    ROUND(SUM(EffectiveCost), 2)           AS effective_cost
FROM target_table
GROUP BY month, ProviderName
ORDER BY month, effective_cost DESC;