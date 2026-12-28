# FinOpsFlow: DuckDB analytical layer (`finopsflow/olap/`)

This folder holds the DuckDB analytical layer of FinOpsFlow (Member 4): loading billing data, SQL cost queries, FOCUS-compatible views, tests, and a performance benchmark.

Database: **DuckDB** (a single local file, `finopsflow.duckdb`, created in the project root and ignored by Git).
Note: the project specification mentions ClickHouse for the 10M-row benchmark. This work benchmarks DuckDB and reports the measured results; whether ClickHouse is required is still to be confirmed with the mentor.

## 1. Setup

```
pip install duckdb pandas psutil
```
`psutil` is optional (it is only used to report total RAM in the benchmark).

Large dataset files are not stored in Git (see `.gitignore`). Download them from the shared Drive into `datasets/` before loading.

## 2. Scripts

| Script | Purpose |
|---|---|
| `clickhouse_benchmark.py` | Load the synthetic 10M-row Parquet file into ClickHouse (run inside WSL) and time the monthly SUM(EffectiveCost) query; writes a report with schema, runs and configuration. |
| `duckdb_synthetic_benchmark.py` | Same query and file in DuckDB, from a loaded table and straight from the Parquet file. |
| `load_sample_data.py` | Load one CSV, CSV.GZ or Parquet file into a DuckDB table and print a validation report (row count, key FOCUS columns, total cost, date range, providers). |
| `load_all.py` | Load every AWS, Azure and FOCUS-sample file found under `datasets/` into its own table (files over 100 MB are skipped unless `--include-large`). |
| `load_cross_cloud.py` | Load the cleaned AWS and Azure FOCUS Parquet files from `datasets/processed/cleaned/` into DuckDB and compare them (rows, cost totals, date ranges, column match). |
| `demo.py` | One-command demo for the review: data overview, provider comparison, monthly, service, region and resource views, data checks, live timing, and the saved benchmark and optimization results (`--pause` waits for Enter between sections). |
| `check_resource_case.py` | Find resources whose `ResourceId` appears with different letter case, and how much cost sits on them. |
| `inspect_parquet.py` | Print the schema, row count and first rows of a Parquet file without loading it. |
| `count_dataset_rows.py` | Count rows in every data file under `datasets/` (used to look for a real 10M-row file). |
| `create_sample_table.py` | Small example table, used to check that DuckDB works. |
| `create_billing_tables.py` | Create the common view `focus_unified` and the summary views (see section 4). |
| `run_queries.py` | Run a `.sql` file of named queries against any table or view. |
| `test_monthly_aggregations.py` | Eight consistency checks on monthly and provider aggregations. |
| `performance_benchmark.py` | Build a 10M-row table and time the cost queries; writes `results/benchmark_report.md` and `.csv`. |
| `optimize_resource_query.py` | Compare four ways of writing the resource-wise query; writes `results/optimization_report.md`. |

SQL files in `sql/`:

| File | Contents |
|---|---|
| `basic_queries.sql` | Five starter queries (total, top services, by day, by month, by charge category). |
| `cost_analysis_queries.sql` | Seven FOCUS queries using `EffectiveCost`: total expenditure, monthly, service-wise, resource-wise, region-wise, provider comparison, monthly by provider. |
| `aws_cur_queries.sql` | Eight queries for the raw AWS CUR 2.0 column names. |

In the SQL files the table name is written as `target_table`; `run_queries.py` replaces it with the table you pass in `--table`.

## 3. How to run (in order)

```
:: 1. Check the environment
python finopsflow\olap\create_sample_table.py

:: 2. Load the data
python finopsflow\olap\load_all.py
python finopsflow\olap\load_sample_data.py --csv datasets\FOCUS-1.0\focus_data_table.csv.gz --table focus_full
python finopsflow\olap\load_sample_data.py --csv datasets\processed\reports\aws_focus_transformed.parquet --table aws_focus
python finopsflow\olap\load_cross_cloud.py

:: 3. Build the common views (AWS + Azure by default)
python finopsflow\olap\create_billing_tables.py

:: 4. Run the cost queries and the tests
python finopsflow\olap\run_queries.py --table focus_unified --sql finopsflow\olap\sql\cost_analysis_queries.sql
python finopsflow\olap\test_monthly_aggregations.py --table focus_unified

:: 5. Raw AWS CUR queries
python finopsflow\olap\run_queries.py --table finopsflow_aws_cur_00001 --sql finopsflow\olap\sql\aws_cur_queries.sql

:: 6. Benchmark and optimization
python finopsflow\olap\performance_benchmark.py
python finopsflow\olap\optimize_resource_query.py
```

## 4. Tables and views

| Name | Type | Rows | Source |
|---|---|---:|---|
| `focus_full` | table | 5,488,359 | `datasets/FOCUS-1.0/focus_data_table.csv.gz` (FOCUS 1.0 sample, 4 providers) |
| `aws_cross_cloud` | table | 163 | `datasets/processed/cleaned/aws_focus_cross_cloud_aligned.parquet` (AWS FOCUS, 96 columns) |
| `azure_cross_cloud` | table | 135,253 | `datasets/processed/cleaned/azure_focus_cross_cloud_aligned.parquet` (Azure FOCUS, same 96 columns, 1 to 19 Jun 2024) |
| `azure_actual_aligned` | table | 135,253 | Identical data to `azure_cross_cloud` |
| `azure_amortized_aligned` | table | 135,271 | Azure amortized costs (36,040.60 against 35,445.86 actual); kept separate, see below |
| `aws_focus` | table | 163 | `datasets/processed/reports/aws_focus_transformed.parquet` (team's AWS account in FOCUS format) |
| `finopsflow_aws_cur_00001` | table | 163 | `datasets/aws-billing/FinOpsFlow_AWS_CUR-00001.snappy.parquet` (raw AWS CUR 2.0) |
| `ea_*`, `mca_*` reservation tables | tables | 1 to 300 | Azure reservation CSVs (details, recommendations, transactions) |
| `focus_bench` | table | 10,000,000 | Built by the benchmark (see section 6) |
| `focus_unified` | view | 135,416 | `aws_cross_cloud` + `azure_cross_cloud` by default; core FOCUS columns, each row tagged with `SourceTable`. Add `focus_full` with `--tables aws_cross_cloud azure_cross_cloud focus_full` (5,488,522+ rows) |
| `v_provider_summary`, `v_monthly_cost`, `v_service_cost` | views | | Summaries over `focus_unified` |

`focus_unified` keeps 18 core FOCUS columns. A column that a source table lacks becomes NULL, and time-zone aware timestamps are converted to UTC so tables line up. Views are stored inside `finopsflow.duckdb`, which is not in Git, so run `create_billing_tables.py` to recreate them.

Azure actual and amortized describe the same usage costed two ways, so only one of them (`azure_cross_cloud`, the actual version) goes into `focus_unified`. Putting both in would count Azure costs twice; `create_billing_tables.py` prints a warning if several Azure tables are given.

## Data sources and date ranges

| Table / view | Source file | Rows | Dates covered |
|---|---|---:|---|
| focus_full | datasets/FOCUS-1.0/focus_data_table.csv.gz (public FOCUS 1.0 sample, not stored in Git) | 5,488,359 | March 2024 (115 rows) and September 2024 (5,488,244 rows) |
| aws_cross_cloud | datasets/processed/cleaned/aws_focus_cross_cloud_aligned.parquet | 163 | 9 to 14 December 2026 (billing period 1 Dec 2026 to 1 Jan 2027) |
| azure_cross_cloud | datasets/processed/cleaned/azure_focus_cross_cloud_aligned.parquet | 135,253 | 1 to 19 June 2024 |
| focus_unified (view) | aws_cross_cloud + azure_cross_cloud (UNION ALL BY NAME) | 135,416 | both periods above |

`focus_full` is for large-scale OLAP testing and is not expected to reconcile with the team's standardized AWS and Azure outputs.

### How to read the provider comparison

The AWS and Azure data come from different periods and different sources: AWS is a single account in December 2026 (mostly zero-cost lines, total about 0), Azure is June 2024 (35,445.86). The two never overlap in time, so the provider comparison and the monthly view are not a like-for-like month and must not be read as Azure being the whole spend or as a trend between providers.

### Source-to-output reconciliation

### Source-to-output reconciliation

Run `python finopsflow/olap/reconcile_sources.py`; the full output with file sizes, SHA-256 checksums and totals is in `finopsflow/olap/results/reconciliation.md`.

It recounts every source file directly and compares it with the DuckDB table:

- **focus_full vs focus_data_table.csv.gz:** MATCH — 5,488,359 rows; EffectiveCost 74,923.44; BilledCost 103,121.71.
- **aws_cross_cloud vs its Parquet file:** MATCH — 163 rows; EffectiveCost approximately 0.00; BilledCost approximately 0.00.
- **azure_cross_cloud vs its Parquet file:** MATCH — 135,253 rows; EffectiveCost 35,445.86; BilledCost 35,445.86.
- **focus_unified vs the sum of the two Parquet files:** MATCH — 135,416 rows; EffectiveCost 35,445.86; BilledCost 35,445.86.

The `focus_unified` view contains 163 AWS rows and 135,253 Azure rows.

**Overall reconciliation: ALL CHECKS MATCH.**

Cost tolerance: 0.01.

## 5. AWS CUR 2.0 schema notes

File: `FinOpsFlow_AWS_CUR-00001.snappy.parquet`, 163 rows, about 125 columns, one AWS account, billing period 1 Dec 2026 to 1 Jan 2027, usage dated 9 to 10 Dec 2026.

| Column group | Examples |
|---|---|
| Billing (`bill_*`) | `bill_bill_type`, `bill_billing_period_start_date`, `bill_payer_account_id` |
| Line item (`line_item_*`) | `line_item_unblended_cost`, `line_item_net_unblended_cost`, `line_item_blended_cost`, `line_item_usage_start_date`, `line_item_product_code`, `line_item_line_item_type`, `line_item_usage_type`, `line_item_resource_id` |
| Pricing (`pricing_*`) | `pricing_public_on_demand_cost`, `pricing_unit`, `pricing_term` |
| Product (`product_*`) | `product_servicecode`, `product_region_code`, `product_instance_type`, `product_product_family` |
| Reservation (`reservation_*`) | `reservation_effective_cost`, `reservation_unused_quantity` |
| Savings plan (`savings_plan_*`) | `savings_plan_savings_plan_effective_cost`, `savings_plan_used_commitment` |
| Key-value (MAP) columns | `product`, `tags`, `resource_tags`, `cost_category`, `discount` |

Data quality (raw CUR table): 73 rows with zero unblended cost, 27 with negative cost, none NULL. Many rows are tax or free-tier lines, so total cost is close to zero.

Mapped FOCUS table (`aws_focus`, 45 columns): all 7 key FOCUS columns are present, but `ContractedCost`, `ResourceName`, `ResourceType` and `RegionName` are not mapped (so every row has a NULL region), `ServiceCategory` is empty for some rows, and `PublisherName` is entirely empty.

## 6. Results

### Benchmark on the synthetic 10M-row dataset (ClickHouse and DuckDB)

Dataset: `aws_azure_focus_aligned_10m.parquet` (SYNTHETIC: 5M AWS EC2 + 5M Azure VM records, 24 columns), not stored in Git. Query: SUM(EffectiveCost) grouped by month of BillingPeriodStart. All 10,000,000 rows loaded in both engines; both return 16,466,659.87 for 2026-12.

| | ClickHouse 27.1 (WSL2, MergeTree) | DuckDB 2.0.1 table | DuckDB reading the Parquet file |
|---|---:|---:|---:|
| First run | 0.414 s | 0.090 s | 0.307 s |
| Warm median | 0.181 s | 0.073 s | 0.178 s |

The 1-second target is met in every case. ClickHouse ran in a WSL2 virtual machine with about 3.7 GB RAM visible, DuckDB ran natively on Windows; the ClickHouse table used default settings (Nullable columns, no sorting key). The first run was not a fully cold run for either engine. Results are in `results_clickhouse/` and `results_synthetic_duckdb/`.

### Data checks (`test_monthly_aggregations.py`, 8 of 8 checks pass)

Run on `focus_unified` (135,416 rows by default, and also on the 5,488,522-row version that includes `focus_full`): monthly effective and billed cost add up to the totals, row counts across months equal the table size, `DATE_TRUNC` and `strftime` give the same monthly totals, the provider split adds up to the total, and there are no NULL dates or NULL `EffectiveCost`.

| Measure | Value |
|---|---:|
| Total effective cost (`focus_full`) | 74,923.44 |
| Total billed cost (`focus_full`) | 103,121.71 |
| Months in the data | 2024-03 (115 rows, Google Cloud), 2024-06 (Azure, 135,253 rows, 1 to 19 Jun only), 2024-09 (5,488,244 rows), 2026-12 (163 AWS rows) |
| Total effective cost (`azure_cross_cloud`) | 35,445.86 (equal to billed cost) |
| Total effective cost (`aws_cross_cloud`) | about 0 (free-tier and tax lines) |

Effective cost by provider (`focus_full`): Microsoft 72,006.16 (96.1%), AWS 1,992.28 (2.7%), Oracle 925.00 (1.2%), Google Cloud 0.00.

### Benchmark: 10,000,000 rows (`performance_benchmark.py`)

The 10M-row table is built from `focus_full` (5,488,359 rows) as one full copy plus a random sample of the remainder (fixed seed 42), because no single dataset file has 10M rows. Distinct providers, months, services, regions and resources equal the source (4, 2, 117, 72, 563,846). Each query ran once as a warm-up and then five timed runs. Machine details are in the Environment section of `results/benchmark_report.md`.

| Query | Result rows | Median (s) |
|---|---:|---:|
| total_cloud_expenditure | 1 | 0.022 |
| monthly_cost_aggregation | 2 | 0.111 |
| service_wise_cost_top15 | 15 | 0.096 |
| resource_wise_cost_top15 | 15 | 0.909 |
| region_wise_cost_top15 | 15 | 0.117 |
| provider_comparison | 4 | 0.040 |
| monthly_cost_by_provider | 4 | 0.144 |

All seven queries had a median under 1 second on this machine. The resource-wise query is the closest to the limit (0.909 s median, 0.864 to 0.940 s across runs) because it compares resource ids without letter case; with run-to-run variation of 10 to 20%, it could exceed 1 second on a slower machine. Lower-casing `ResourceId` once during cleaning would remove that cost. The 1-second target comes from the project specification, which states it for ClickHouse. Timings vary by 10 to 20% between runs, and repeating rows to reach 10M can make results slightly optimistic compared with 10M genuinely different rows.

### Resource-wise query optimization (`optimize_resource_query.py`, 10M rows)

These variant timings were measured before the case-insensitive grouping was added to the standard query, so they compare the four query shapes with the same case-sensitive grouping.

| Variant | Median (s) | Speed-up |
|---|---:|---:|
| A. Group by ResourceId, ResourceName, ResourceType, ProviderName | 1.178 | 1.0x |
| B. Group by ResourceId only | 1.055 | 1.1x |
| C. Top 15 ResourceIds first, then join for names | 0.714 | 1.7x |
| D. Pre-aggregated summary table (3.99 s to build) | 0.037 | 31.6x |

Variants B, C and D return identical results. Variant A returned different results in 4 of its top 15 rows: some resources have a NULL name or type on certain lines and a value on others, so grouping by four columns split them into two rows and understated their cost. The standard query in `cost_analysis_queries.sql` is variant C, grouped on `LOWER(ResourceId)` so that spellings differing only in letter case are merged (see section 7); the lower-casing adds some run time, so the benchmark figure for this query was measured with it included. Variant D is fastest but holds a snapshot that must be rebuilt when the data changes.

## 7. Findings and limitations

Azure FOCUS data (`azure_cross_cloud`), for the owners of the mapping and cleaning:

- `BilledCost` equals `EffectiveCost` in every Azure table, `ListCost` is 0 and `ContractedCost` is empty, so Azure discounts and list prices are not visible yet.
- `ResourceType` is empty for Azure resources, and `ResourceName` shows only the parent (for example the server name for a database).
- `ServiceName` holds the resource provider (for example `Microsoft.Fabric`, `microsoft.web`, `MICROSOFT.DATAFACTORY`, with inconsistent letter case) while `ServiceCategory` holds product names such as "Azure App Service", whereas the FOCUS sample uses `ServiceCategory` for values like Compute or Databases.
- `RegionName` uses raw Azure codes with mixed case (`westus2`, `EastUS`, `canadaeast`).
- `ResourceId` letter case varies between rows. Azure resource ids are case-insensitive, but grouping by the raw text splits a resource across rows: 45 of 641 Azure resources (7%) appear with 2 to 4 spellings, holding 3,600.45 of the 35,445.86 total cost (10.2%). `focus_full` is almost unaffected (2 of 563,844 resources, 0.00 cost). Lowercasing `ResourceId` once during cleaning would fix this for every consumer of the data; until then the standard resource query groups on `LOWER(ResourceId)`.
- One Microsoft Fabric capacity is 58% of Azure cost (20,551.68 of 35,445.86), and `westus2` is 74% of regional cost.

General:

- `focus_full` is dominated by one resource (a Microsoft Fabric capacity, about 41,100 of the 74,900 effective cost).
- Region names are not standardized across providers (for example "West US 2", "US West (Oregon)", "us-sanjose-1"), and about 21,700 rows have no region.
- AWS billed cost (31,145) is far above its effective cost (1,992) in `focus_full`; how `EffectiveCost` is derived for those rows should be confirmed with Member 1 or 2.
- The data covers 2024 and December 2026 with nothing in between, so "monthly" analysis has little time depth.
- `focus_unified` mixes the public FOCUS sample with the team's own AWS account; use the `SourceTable` column to separate them.
- Azure billing data and the final FOCUS mappings from the other members are still to be added.