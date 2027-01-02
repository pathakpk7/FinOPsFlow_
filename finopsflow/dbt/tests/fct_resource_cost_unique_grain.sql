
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
    COUNT(*) AS duplicate_count

FROM {{ ref('fct_resource_cost') }}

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

HAVING COUNT(*) > 1
