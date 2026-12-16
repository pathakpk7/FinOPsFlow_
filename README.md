# FinOpsFlow – Cloud Cost Intelligence & Unit Economics Engine

## Project Overview
FinOpsFlow is a cloud cost intelligence project designed to analyse cloud billing data, standardize cost information, and understand cloud spending.

## Problem Statement
Cloud platforms generate billing data in different formats, making it difficult to understand, compare, and monitor cloud expenditure. FinOpsFlow aims to simplify cloud cost analysis through standardized billing data and cost intelligence.

## Project Objectives
- Collect AWS and Azure billing datasets.
- Standardize cloud cost information using the FOCUS specification.
- Analyse cloud costs using DuckDB and SQL.
- Calculate unit economics using usage and cost information.
- Develop dashboards for cloud cost monitoring.
- Identify unusual changes in cloud spending.

## Technologies
- Python
- Pandas
- PyArrow
- DuckDB
- SQL
- Apache Arrow
- dbt
- Dashboard tools

## Python Ingestion Pipeline

The Python ingestion module handles AWS and Azure billing datasets.

### AWS Ingestion
- Reads AWS CUR 2.0 Parquet billing data.
- Inspects rows, columns and data types.
- Analyses missing values.
- Generates an AWS ingestion report.

### Azure Ingestion
- Reads Azure billing CSV files.
- Processes files in chunks for memory efficiency.
- Tracks row counts, columns and missing values.
- Generates an Azure ingestion summary.

### Parquet Conversion
- Converts selected Azure billing CSV files into Parquet format.
- Verifies generated Parquet files by reading them back.

### Data Validation
- Validates AWS Parquet, Azure CSV and generated Azure Parquet files.
- Checks row counts, columns, data types and missing values.
- Generates a validation report.

## Reports
Generated reports are stored in the `reports/` directory:

- `reports/aws/aws_ingestion_report.csv`
- `reports/azure/azure_ingestion_summary.csv`
- `reports/validation/validation_report.csv`

## Execution Instructions

Run commands from the project root directory.

### Install Required Libraries
```bash
pip install pandas pyarrow duckdb
```

### Run AWS Ingestion
```bash
python finopsflow/ingest/aws_ingestion.py
```

### Run Azure Ingestion
```bash
python ingest/azure_ingestion.py
```

### Run Data Validation
```bash
python ingest/validate_ingestion.py
```

### Run CSV to Parquet Conversion
```bash
python finopsflow/ingest/csv_to_parquet.py
```

## Expected Outcome
A system that organizes cloud billing information, analyses cloud expenditure, calculates unit economics, and helps monitor unusual cost changes.

### Azure DuckDB Integration

The Azure DuckDB loader integrates Azure reservation Parquet datasets into DuckDB.

**Features**
- Loads Azure reservation details.
- Loads Azure reservation recommendations.
- Loads Azure reservation transactions.
- Creates three separate DuckDB tables.
- Checks whether required Parquet files exist.
- Displays row counts after loading.

**Generated Tables**
| Table Name | Rows |
|---|---:|
| azure_reservation_details | 473 |
| azure_reservation_recommendations | 46 |
| azure_reservation_transactions | 5 |

**Execution**

Run from the project root directory:

```bash
python finopsflow/ingest/azure_duckdb_loader.py
```

**Expected Output**

```text
azure_reservation_details: 473 rows
azure_reservation_recommendations: 46 rows
azure_reservation_transactions: 5 rows

Azure DuckDB loading completed successfully!
```
