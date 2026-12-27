SELECT
    charge_date,
    billing_currency,
    SUM(billed_cost) AS total_billed_cost,
    SUM(effective_cost) AS total_effective_cost,
    SUM(list_cost) AS total_list_cost,
    COUNT(*) AS billing_record_count,
    COUNT(DISTINCT source_provider) AS provider_count
FROM {{ ref('int_cloud_billing') }}
GROUP BY
    charge_date,
    billing_currency
