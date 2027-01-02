
-- Resource-level cloud cost analytics mart.
-- Grain: date + provider + account + resource + service + currency.

SELECT
    charge_date,
    source_provider,
    provider_name,
    billing_account_id,
    sub_account_id,
    resource_id,
    service_category,
    service_name,
    billing_currency,

    SUM(billed_cost) AS total_billed_cost,
    SUM(effective_cost) AS total_effective_cost,
    SUM(list_cost) AS total_list_cost,

    COUNT(*) AS billing_record_count

FROM {{ ref('int_cloud_billing') }}

GROUP BY
    charge_date,
    source_provider,
    provider_name,
    billing_account_id,
    sub_account_id,
    resource_id,
    service_category,
    service_name,
    billing_currency
