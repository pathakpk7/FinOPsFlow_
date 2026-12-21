# DuckDB Performance Benchmark

Benchmark of the FinOpsFlow cost analysis queries on a 10,000,000-row FOCUS table.

## Environment

| Item | Value |
|---|---|
| Date | 2026-12-21 16:21 |
| OS | Windows 11 Home Single Language (build 26300) |
| CPU | 11th Gen Intel(R) Core(TM) i5-1135G7 @ 2.40GHz |
| Physical CPU cores | 4 |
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

- Table `focus_bench` built from `focus_full` (reused from an earlier run).
- Only the columns the queries use were copied: ProviderName, ServiceName, ServiceCategory, ResourceId, ResourceName, ResourceType, RegionName, ChargePeriodStart, EffectiveCost, BilledCost, ListCost, ContractedCost.
- If the source had fewer rows than the target, the source was repeated in full as many times as fits and the remainder was filled with a random sample of the source (fixed seed 42), so the provider, month, service and region mix matches the source. Distinct values per column are therefore the same as in the source data.
- Distinct values: providers 4 (source 4), months 2 (source 2), services 117 (source 117), regions 72 (source 72), resources 563,846 (source 563,846).
- Each query ran once as a warm-up (not timed), then 5 timed runs. Time covers executing the query and fetching all result rows (`time.perf_counter`).
- Reference target from the project specification: under 1 second (stated for ClickHouse; this report measures DuckDB).

## Results

| Query | Result rows | Min (s) | Median (s) | Mean (s) | Max (s) | Median under 1 s |
|---|---:|---:|---:|---:|---:|:---:|
| total_cloud_expenditure | 1 | 0.021 | 0.022 | 0.023 | 0.026 | Yes |
| monthly_cost_aggregation | 2 | 0.110 | 0.111 | 0.112 | 0.115 | Yes |
| service_wise_cost_top15 | 15 | 0.095 | 0.096 | 0.097 | 0.100 | Yes |
| resource_wise_cost_top15 | 15 | 0.864 | 0.909 | 0.908 | 0.940 | Yes |
| region_wise_cost_top15 | 15 | 0.112 | 0.117 | 0.119 | 0.134 | Yes |
| provider_comparison | 4 | 0.037 | 0.040 | 0.043 | 0.059 | Yes |
| monthly_cost_by_provider | 4 | 0.141 | 0.144 | 0.144 | 0.150 | Yes |

**Summary:** 7 of 7 queries had a median under 1 s (fastest 0.022 s, slowest 0.909 s, total of medians 1.439 s).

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
-- Resource ids are case-insensitive in Azure, so group on the lower-cased id. WITH top_resources AS ( SELECT LOWER(ResourceId) AS rid, SUM(EffectiveCost) AS cost FROM focus_bench WHERE ResourceId IS NOT NULL GROUP BY LOWER(ResourceId) ORDER BY cost DESC, rid LIMIT 15 ) SELECT ANY_VALUE(t.ResourceId) AS ResourceId, ANY_VALUE(t.ResourceName) AS ResourceName, ANY_VALUE(t.ProviderName) AS ProviderName, ROUND(ANY_VALUE(top_resources.cost), 2) AS effective_cost FROM focus_bench t JOIN top_resources ON LOWER(t.ResourceId) = top_resources.rid GROUP BY top_resources.rid ORDER BY effective_cost DESC, top_resources.rid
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
