# FinOpsFlow dbt Analytics Setup

This directory contains the dbt analytics project for FinOpsFlow. It uses DuckDB to transform AWS and Azure FOCUS billing data and application usage data into analytical models.

## 1. Prerequisites

Install dbt Core and the DuckDB adapter:

    pip install dbt-core dbt-duckdb

## 2. Configure Environment Variables

Run these commands from the repository root.

### Linux / GitHub Codespaces / macOS

    export FINOPSFLOW_DATA_DIR="$PWD/datasets"
    export FINOPSFLOW_DUCKDB_PATH="$PWD/finopsflow/olap/finopsflow.duckdb"

### Windows PowerShell

    $repo = (Get-Location).Path.Replace('\', '/')
    $env:FINOPSFLOW_DATA_DIR = "$repo/datasets"
    $env:FINOPSFLOW_DUCKDB_PATH = "$repo/finopsflow/olap/finopsflow.duckdb"

- `FINOPSFLOW_DATA_DIR` specifies the input datasets directory.
- `FINOPSFLOW_DUCKDB_PATH` specifies the DuckDB database file.

Both variables have project-relative defaults when running from the repository root.

## 3. Configure the dbt Profile

Create or update `~/.dbt/profiles.yml` with:

    finopsflow_duckdb:
      target: dev
      outputs:
        dev:
          type: duckdb
          path: "{{ env_var('FINOPSFLOW_DUCKDB_PATH', 'finopsflow/olap/finopsflow.duckdb') }}"
          schema: main
          threads: 4

On Windows, the profile directory is normally `%USERPROFILE%\.dbt`.

The profile is a local configuration file and should not be committed to the repository.

## 4. Validate the Configuration

Run from the repository root:

    dbt debug --project-dir finopsflow/dbt --profiles-dir ~/.dbt

A successful result confirms that dbt can connect to DuckDB.

## 5. Build Models and Run Tests

    dbt build --project-dir finopsflow/dbt --profiles-dir ~/.dbt

This builds the dbt models and executes the configured tests.

## 6. Important Notes

- Run dbt commands from the repository root so default relative paths resolve correctly.
- Set environment variables again in a new terminal session if they are not configured permanently.
- Ensure the required input datasets are available.
- Do not commit local database files, generated dbt artifacts, or personal profile configuration.


## 7. Analytics Models

The dbt project contains 12 models organized into three layers.

### Staging Layer

These models prepare and standardize source data:

- `stg_aws_billing` - AWS billing data.
- `stg_azure_billing` - Azure FOCUS billing data.
- `stg_synthetic_billing` - Synthetic billing data for unit economics.
- `stg_application_usage_dau_daily` - Daily active user data.
- `stg_application_usage_user_day` - User-level daily activity data.

### Intermediate Layer

- `int_cloud_billing` - Combines standardized AWS and Azure billing records into a common cloud billing structure.

### Marts Layer

These models provide analytics-ready tables:

- `fct_provider_cost` - Cost aggregated by cloud provider.
- `fct_service_cost` - Cost aggregated by cloud service.
- `fct_account_cost` - Cost aggregated by billing account and subaccount.
- `fct_daily_cloud_cost` - Daily cloud cost analysis.
- `fct_daily_active_users` - Daily active user metrics.
- `fct_cost_per_user` - Daily cost-per-active-user analysis using synthetic billing and validated DAU data.

## 8. Validation Results

The dbt build completed successfully with the following results:

- Models: 12
- Staging views: 5
- Intermediate views: 1
- Mart tables: 6
- Data tests: 48 passed
- Total successful build operations: 60
- Warnings: 0
- Errors: 0

### Billing Reconciliation

The standardized billing data was checked against source totals.

| Provider | Records | Billed Cost (USD) | Effective Cost (USD) |
|---|---:|---:|---:|
| AWS | 163 | Approximately 0.00 | Approximately 0.00 |
| Azure | 135,272 | 35,445.86 | 36,040.60 |

AWS is a small sample with very small positive and negative cost values. Its near-zero net total should not be interpreted as representative cloud spending.

Azure source totals match the standardized billing data.

### Important Data Observations

- AWS billing dates cover December 9–14, 2026.
- Azure billing dates cover June 1–19, 2024.
- The two providers cover different date ranges and should not be treated as a same-period comparison.
- An Azure subscription was identified with approximately $381.48 in effective cost despite near-zero billed cost. Virtual Machines and Virtual Machine Scale Sets account for most of this difference. The precise source-level explanation requires further investigation.

## 9. Database Output

The dbt target database is:

`finopsflow/olap/finopsflow.duckdb`

It contains the 12 dbt models listed above.

The root-level `finopsflow.duckdb` and `finopsflow/olap/finopsflow.vercel.duckdb` are separate databases and should not be confused with the dbt target database.

Generated dbt files are stored under `target/` and are build artifacts, not source models.
