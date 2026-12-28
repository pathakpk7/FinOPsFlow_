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