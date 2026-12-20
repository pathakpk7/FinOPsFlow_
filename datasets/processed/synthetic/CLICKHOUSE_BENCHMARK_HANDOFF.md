
# FinOpsFlow - ClickHouse Benchmark Handoff

## Ownership

- Dataset preparation: Member 2 - Prasoon
- ClickHouse benchmark: Member 4 - Bhanu

## Dataset Information

| Metric | Value |
|---|---:|
| AWS EC2 records | 5,000,000 |
| Azure VM records | 5,000,000 |
| Total records | 10,000,000 |
| Unified columns | 24 |
| File size | 398.5 MB |
| Format | Parquet |
| Compression | Snappy |
| Validation | PASS |

## Dataset Location

`C:\Users\patha\OneDrive\Desktop\FinOPsFlow_\datasets\processed\synthetic\aws_azure_focus_aligned_10m.parquet`

## Monthly EffectiveCost Reference

BillingMonth  TotalEffectiveCost
     2026-12         16466659.87

## Required ClickHouse Benchmark

    SELECT
        toStartOfMonth(BillingPeriodStart) AS BillingMonth,
        SUM(EffectiveCost) AS TotalEffectiveCost
    FROM finopsflow_billing
    GROUP BY BillingMonth
    ORDER BY BillingMonth;

## Performance Requirement

The query must execute in less than 1 second over 10 million records.

## Benchmark Status

PENDING - To be measured by Member 4 (Bhanu).

## Data Classification

This is synthetic billing data generated for development and
performance benchmarking. It does not represent actual AWS
or Azure invoices.
