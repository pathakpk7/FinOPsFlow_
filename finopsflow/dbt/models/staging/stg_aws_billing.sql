SELECT
    'AWS' AS source_provider,
    CAST(ProviderName AS VARCHAR) AS provider_name,
    CAST(BillingAccountId AS VARCHAR) AS billing_account_id,
    CAST(SubAccountId AS VARCHAR) AS sub_account_id,
    CAST(BillingPeriodStart AS TIMESTAMP) AS billing_period_start,
    CAST(BillingPeriodEnd AS TIMESTAMP) AS billing_period_end,
    CAST(ChargePeriodStart AS TIMESTAMP) AS charge_period_start,
    CAST(ChargePeriodEnd AS TIMESTAMP) AS charge_period_end,
    CAST(BillingCurrency AS VARCHAR) AS billing_currency,
    CAST(BilledCost AS DOUBLE) AS billed_cost,
    CAST(EffectiveCost AS DOUBLE) AS effective_cost,
    CAST(ListCost AS DOUBLE) AS list_cost,
    CAST(ChargeCategory AS VARCHAR) AS charge_category,
    CASE
        WHEN ServiceName = 'AWS Data Transfer' THEN 'Networking'
        WHEN ServiceName = 'AWS Glue' THEN 'Analytics'
        WHEN ServiceName = 'Amazon Simple Storage Service' THEN 'Storage'
        WHEN ServiceName IN (
            'AWS Key Management Service',
            'AWS Payment Cryptography',
            'AWS Secrets Manager'
        ) THEN 'Security'
        WHEN ServiceName IN (
            'Amazon Simple Notification Service',
            'Amazon Simple Queue Service'
        ) THEN 'Integration'
        ELSE COALESCE(NULLIF(TRIM(CAST(ServiceCategory AS VARCHAR)), ''), 'Other')
    END AS service_category,
    CAST(ServiceName AS VARCHAR) AS service_name,
    NULLIF(LOWER(TRIM(CAST(ResourceId AS VARCHAR))), '') AS resource_id,
    CAST(AWS_ChargeType AS VARCHAR) AS provider_charge_type,
    CAST(AWS_UsageType AS VARCHAR) AS provider_usage_type,
    CAST(NULL AS VARCHAR) AS cost_center,
    CAST(NULL AS VARCHAR) AS resource_group_name
FROM read_parquet('{{ env_var('FINOPSFLOW_DATA_DIR', 'datasets') }}/processed/reports/aws_focus_transformed.parquet')
