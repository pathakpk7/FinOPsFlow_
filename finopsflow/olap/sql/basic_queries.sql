-- FinOpsFlow basic cost queries (Member 4)
-- Works on any table in FOCUS format. The runner replaces target_table with the table name.

-- name: total_cost
SELECT
    COUNT(*)                   AS line_items,
    ROUND(SUM(BilledCost), 2)    AS total_billed_cost,
    ROUND(SUM(EffectiveCost), 2) AS total_effective_cost
FROM target_table;

-- name: cost_by_service_top10
SELECT
    ServiceName,
    ROUND(SUM(BilledCost), 2) AS billed_cost,
    COUNT(*)                  AS line_items
FROM target_table
GROUP BY ServiceName
ORDER BY billed_cost DESC
LIMIT 10;

-- name: cost_by_day
SELECT
    CAST(ChargePeriodStart AS DATE) AS usage_date,
    ROUND(SUM(BilledCost), 2)       AS billed_cost
FROM target_table
GROUP BY usage_date
ORDER BY usage_date
LIMIT 31;

-- name: cost_by_month
SELECT
    DATE_TRUNC('month', ChargePeriodStart) AS month,
    ROUND(SUM(BilledCost), 2)              AS billed_cost,
    ROUND(SUM(EffectiveCost), 2)           AS effective_cost
FROM target_table
GROUP BY month
ORDER BY month;

-- name: cost_by_charge_category
SELECT
    ChargeCategory,
    ROUND(SUM(BilledCost), 2) AS billed_cost,
    COUNT(*)                  AS line_items
FROM target_table
GROUP BY ChargeCategory
ORDER BY billed_cost DESC;