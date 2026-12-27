SELECT
    CAST(project_id AS VARCHAR) AS project_id,
    CAST(usage_start_time AS DATE) AS usage_date,
    CAST(service AS VARCHAR) AS service,
    CAST(sku AS VARCHAR) AS sku,
    CAST(region AS VARCHAR) AS region,
    CAST(cost AS DOUBLE) AS cost,
    CAST(credits AS DOUBLE) AS credits,
    CAST(instance AS VARCHAR) AS instance
FROM read_csv_auto(
    '/workspaces/FinOPsFlow_/datasets/cloud_cost_anamoly/synthetic_billing.csv'
)
WHERE CAST(usage_start_time AS DATE)
      BETWEEN DATE '2025-12-10' AND DATE '2025-12-31'
