# FinOpsFlow - ClickHouse Benchmark Handoff

## Ownership

- Dataset preparation and validation: Member 2 - Prasoon
- ClickHouse ingestion, OLAP and performance benchmarking: Member 4 - Bhanu

## Dataset Information

| Metric | Value |
|---|---:|
| AWS EC2 records | 5,000,000 |
| Azure VM records | 5,000,000 |
| Total records | 10,000,000 |
| Unified columns | 24 |
| File size | 398.5 MB |
| Format | Apache Parquet |
| Compression | Snappy |
| Validation | PASS |
| Data classification | Synthetic |

## Dataset Location

**Google Drive:**

https://drive.google.com/drive/u/0/folders/10IJnGZ3Goe2ZdvuGTt9HlzOI8siIXIse

**Dataset filename:**

`aws_azure_focus_aligned_10m.parquet`

Original local path:

`datasets/processed/synthetic/aws_azure_focus_aligned_10m.parquet`

## Monthly EffectiveCost Reference

| BillingMonth | TotalEffectiveCost |
|---|---:|
| 2026-12 | 16,466,659.87 |

This value is the expected reference total for validating the imported dataset.

## Member 4 - Required Tasks

### 1. ClickHouse Setup
- Install and configure ClickHouse.
- Create the `finopsflow` database.
- Create the `finopsflow_billing` table using the 24 unified dataset columns.
- Select appropriate data types for the FOCUS fields.

### 2. Dataset Ingestion
- Download the Parquet file from Google Drive.
- Import all 10 million records into ClickHouse.
- Verify the imported record count.
- Confirm that AWS and Azure records are both present.
- Preserve the original Parquet file.

### 3. Data Validation

Verify the following:

- Total records: 10,000,000.
- AWS records: 5,000,000.
- Azure records: 5,000,000.
- Monthly EffectiveCost total: 16,466,659.87.

### 4. Required ClickHouse Benchmark

Execute:

```sql
SELECT
    toStartOfMonth(BillingPeriodStart) AS BillingMonth,
    SUM(EffectiveCost) AS TotalEffectiveCost
FROM finopsflow_billing
GROUP BY BillingMonth
ORDER BY BillingMonth;
```

### 5. Performance Measurement

- Measure query execution time.
- Repeat the query to observe warm-cache performance.
- Record cold-cache performance where practical.
- Compare measured execution time against the project requirement.
- Capture supporting screenshots and query outputs.

## Performance Requirement

The query must execute in **less than 1 second over 10 million records**.

The performance target is pending until verified through actual measurements.

## Required Deliverables from Member 4

1. ClickHouse database and table.
2. Table creation SQL script.
3. Dataset ingestion SQL or import procedure.
4. Successful 10-million-record ingestion confirmation.
5. Record-count and cost-validation results.
6. Benchmark SQL query.
7. Query execution-time measurements.
8. Screenshots of query execution and results.
9. Final benchmark report comparing measured performance against the target.

## Benchmark Status

**PENDING - To be measured by Member 4 (Bhanu).**

## Data Classification

This is synthetic billing data generated for development, normalization demonstration and performance benchmarking.

It does not represent actual AWS or Azure invoices. Cost values are illustrative and should not be interpreted as actual cloud-provider pricing.

## Ownership Boundary

Member 2 is responsible for preparing and validating the unified dataset.

Member 4 is responsible for ClickHouse setup, ingestion, OLAP queries and performance benchmarking.

The original Parquet dataset must remain unchanged.