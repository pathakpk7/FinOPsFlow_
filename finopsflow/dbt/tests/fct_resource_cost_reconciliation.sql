WITH source_totals AS (
    SELECT
        source_provider,
        billing_currency,
        COUNT(*) AS source_record_count,
        SUM(billed_cost) AS source_billed_cost,
        SUM(effective_cost) AS source_effective_cost,
        SUM(list_cost) AS source_list_cost
    FROM {{ ref('int_cloud_billing') }}
    GROUP BY
        source_provider,
        billing_currency
),

mart_totals AS (
    SELECT
        source_provider,
        billing_currency,
        SUM(billing_record_count) AS mart_record_count,
        SUM(total_billed_cost) AS mart_billed_cost,
        SUM(total_effective_cost) AS mart_effective_cost,
        SUM(total_list_cost) AS mart_list_cost
    FROM {{ ref('fct_resource_cost') }}
    GROUP BY
        source_provider,
        billing_currency
)

SELECT
    COALESCE(s.source_provider, m.source_provider) AS source_provider,
    COALESCE(s.billing_currency, m.billing_currency) AS billing_currency,
    s.source_record_count,
    m.mart_record_count,
    s.source_billed_cost,
    m.mart_billed_cost,
    s.source_effective_cost,
    m.mart_effective_cost,
    s.source_list_cost,
    m.mart_list_cost

FROM source_totals s
FULL OUTER JOIN mart_totals m
    ON s.source_provider = m.source_provider
    AND s.billing_currency = m.billing_currency

WHERE
    s.source_record_count IS DISTINCT FROM m.mart_record_count
    OR ABS(COALESCE(s.source_billed_cost, 0) - COALESCE(m.mart_billed_cost, 0)) > 0.01
    OR ABS(COALESCE(s.source_effective_cost, 0) - COALESCE(m.mart_effective_cost, 0)) > 0.01
    OR ABS(COALESCE(s.source_list_cost, 0) - COALESCE(m.mart_list_cost, 0)) > 0.01