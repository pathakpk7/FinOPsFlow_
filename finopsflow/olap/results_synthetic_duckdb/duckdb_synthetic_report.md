# DuckDB Performance Benchmark (synthetic data)

> **The dataset used is SYNTHETIC** (5 million generated AWS EC2 records and 5 million generated Azure VM records, 10 million rows). The original Parquet file was only read, never modified.

## Environment

| Item | Value |
|---|---|
| Date | 2026-12-23 14:20 |
| OS | Windows 11 Home Single Language (build 26300) |
| CPU | 11th Gen Intel(R) Core(TM) i5-1135G7 @ 2.40GHz |
| Physical CPU cores | 4 |
| Logical CPU cores | 8 |
| RAM (GB) | 7.7 |
| Python | 3.11.4 |
| DuckDB version | 2.0.1 |
| DuckDB threads | 8 |
| DuckDB memory limit | 6.2 GiB |

## Load

- File: `aws_azure_focus_aligned_10m.parquet`; table `synthetic_billing`: **10,000,000 rows** (expected 10,000,000): **all records loaded**; loaded in 22.9 s

## Query

```sql
SELECT date_trunc('month', BillingPeriodStart) AS BillingMonth, SUM(EffectiveCost) AS TotalEffectiveCost FROM synthetic_billing GROUP BY BillingMonth ORDER BY BillingMonth;
```

## Execution times

| Source | First run (s) | Later runs: min | median | max |
|---|---:|---:|---:|---:|
| table | 0.0901 | 0.0662 | 0.0733 | 0.0781 |
| parquet file | 0.3066 | 0.1697 | 0.1776 | 0.2024 |

## Query result

| BillingMonth | TotalEffectiveCost |
|---|---:|
| 2026-12-01 | 16,466,659.87 |

## Notes

- DuckDB has no separate cold-cache mode; the first run may be slower because the file is not yet in the OS cache.
- Measured on one laptop (11th Gen Intel(R) Core(TM) i5-1135G7 @ 2.40GHz, 8 logical cores).