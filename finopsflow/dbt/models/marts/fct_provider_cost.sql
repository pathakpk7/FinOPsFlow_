SELECT
    source_provider,
    provider_name,
    billing_currency,
    SUM(billed_cost) AS total_billed_cost,
    SUM(effective_cost) AS total_effective_cost,
    SUM(list_cost) AS total_list_cost,
    COUNT(*) AS billing_record_count,
    COUNT(DISTINCT billing_account_id) AS billing_account_count,
    COUNT(DISTINCT service_name) AS service_count
FROM {{ ref('int_cloud_billing') }}
GROUP BY
    source_provider,
    provider_name,
    billing_currency
