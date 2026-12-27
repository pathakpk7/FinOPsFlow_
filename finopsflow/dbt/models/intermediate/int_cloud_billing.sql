SELECT
    source_provider,
    provider_name,
    billing_account_id,
    sub_account_id,
    CAST(COALESCE(charge_period_start, billing_period_start) AS DATE) AS charge_date,
    billing_period_start,
    billing_period_end,
    charge_period_start,
    charge_period_end,
    billing_currency,
    billed_cost,
    effective_cost,
    list_cost,
    charge_category,
    service_category,
    service_name,
    resource_id,
    provider_charge_type,
    provider_usage_type,
    cost_center,
    resource_group_name
FROM {{ ref('stg_aws_billing') }}

UNION ALL

SELECT
    source_provider,
    provider_name,
    billing_account_id,
    sub_account_id,
    CAST(COALESCE(charge_period_start, billing_period_start) AS DATE) AS charge_date,
    billing_period_start,
    billing_period_end,
    charge_period_start,
    charge_period_end,
    billing_currency,
    billed_cost,
    effective_cost,
    list_cost,
    charge_category,
    service_category,
    service_name,
    resource_id,
    provider_charge_type,
    provider_usage_type,
    cost_center,
    resource_group_name
FROM {{ ref('stg_azure_billing') }}
