# DuckDB Performance Benchmark

Benchmark of the FinOpsFlow cost analysis queries on a 10,000,000-row FOCUS table.

## Environment

| Item | Value |
|---|---|
| Date | 2026-12-19 19:42 |
| OS | Windows 10 (10.0.26300) |
| CPU | Intel64 Family 6 Model 140 Stepping 1, GenuineIntel |
| Logical CPU cores | 8 |
| RAM (GB) | 7.7 |
| Python | 3.11.4 |
| DuckDB version | 2.0.1 |
| DuckDB threads | 8 |
| DuckDB memory limit | 6.2 GiB |
| Database file | finopsflow.duckdb (0.99 GB) |
| Benchmark table | focus_bench, 10,000,000 rows, 12 columns |
| Source table | focus_full |

## Method

- Table `focus_bench` built from `focus_full` (built in 72.4 s).
- Only the columns the queries use were copied: ProviderName, ServiceName, ServiceCategory, ResourceId, ResourceName, ResourceType, RegionName, ChargePeriodStart, EffectiveCost, BilledCost, ListCost, ContractedCost.
- If the source had fewer rows than the target, the source was repeated in full as many times as fits and the remainder was filled with a random sample of the source (fixed seed 42), so the provider, month, service and region mix matches the source. Distinct values per column are therefore the same as in the source data.
- Distinct values: providers 4 (source 4), months 2 (source 2), services 117 (source 117), regions 72 (source 72), resources 563,846 (source 563,846).
- Each query ran once as a warm-up (not timed), then 5 timed runs. Time covers executing the query and fetching all result rows (`time.perf_counter`).
- Reference target from the project specification: under 1 second (stated for ClickHouse; this report measures DuckDB).

## Results

| Query | Result rows | Min (s) | Median (s) | Mean (s) | Max (s) | Median under 1 s |
|---|---:|---:|---:|---:|---:|:---:|
| total_cloud_expenditure | 1 | 0.025 | 0.025 | 0.025 | 0.028 | Yes |
| monthly_cost_aggregation | 2 | 0.116 | 0.121 | 0.119 | 0.121 | Yes |
| service_wise_cost_top15 | 15 | 0.102 | 0.107 | 0.106 | 0.109 | Yes |
| resource_wise_cost_top15 | 15 | 1.022 | 1.202 | 1.177 | 1.300 | No |
| region_wise_cost_top15 | 15 | 0.131 | 0.136 | 0.138 | 0.147 | Yes |
| provider_comparison | 4 | 0.038 | 0.043 | 0.042 | 0.045 | Yes |
| monthly_cost_by_provider | 4 | 0.144 | 0.155 | 0.153 | 0.157 | Yes |

**Summary:** 6 of 7 queries had a median under 1 s (fastest 0.025 s, slowest 1.202 s, total of medians 1.788 s).

## Query details

**total_cloud_expenditure**

```sql
SELECT COUNT(*) AS line_items, ROUND(SUM(EffectiveCost), 2) AS effective_cost, ROUND(SUM(BilledCost), 2) AS billed_cost, ROUND(SUM(ListCost), 2) AS list_cost, ROUND(SUM(ContractedCost), 2) AS contracted_cost FROM focus_bench
```

**monthly_cost_aggregation**

```sql
SELECT DATE_TRUNC('month', ChargePeriodStart) AS month, COUNT(*) AS line_items, ROUND(SUM(EffectiveCost), 2) AS effective_cost, ROUND(SUM(BilledCost), 2) AS billed_cost FROM focus_bench GROUP BY month ORDER BY month
```

**service_wise_cost_top15**

```sql
SELECT ServiceName, ServiceCategory, COUNT(*) AS line_items, ROUND(SUM(EffectiveCost), 2) AS effective_cost FROM focus_bench GROUP BY ServiceName, ServiceCategory ORDER BY effective_cost DESC LIMIT 15
```

**resource_wise_cost_top15**

```sql
SELECT ResourceId, ResourceName, ResourceType, ProviderName, ROUND(SUM(EffectiveCost), 2) AS effective_cost FROM focus_bench WHERE ResourceId IS NOT NULL GROUP BY ResourceId, ResourceName, ResourceType, ProviderName ORDER BY effective_cost DESC LIMIT 15
```

**region_wise_cost_top15**

```sql
SELECT COALESCE(RegionName, 'unknown') AS region, COUNT(*) AS line_items, ROUND(SUM(EffectiveCost), 2) AS effective_cost FROM focus_bench GROUP BY region ORDER BY effective_cost DESC LIMIT 15
```

**provider_comparison**

```sql
SELECT ProviderName, COUNT(*) AS line_items, ROUND(SUM(EffectiveCost), 2) AS effective_cost, ROUND(SUM(BilledCost), 2) AS billed_cost, ROUND(100.0 * SUM(EffectiveCost) / SUM(SUM(EffectiveCost)) OVER (), 2) AS pct_of_total FROM focus_bench GROUP BY ProviderName ORDER BY effective_cost DESC
```

**monthly_cost_by_provider**

```sql
SELECT DATE_TRUNC('month', ChargePeriodStart) AS month, ProviderName, ROUND(SUM(EffectiveCost), 2) AS effective_cost FROM focus_bench GROUP BY month, ProviderName ORDER BY month, effective_cost DESC
```
