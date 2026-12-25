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
python finopsflow/ingest/azure_ingestion.py
```

### Run CSV to Parquet Conversion
```bash
python finopsflow/ingest/csv_to_parquet.py
```

### Run Data Validation
```bash
python finopsflow/ingest/validate_ingestion.py
```

## Validation Results
- AWS ingestion: 163 rows processed.
- Azure ingestion: 6 CSV files processed (524 total rows).
- Azure Parquet conversion: 6 files converted successfully.
- Total files validated: 13.
- Successful files: 13.
- Failed files: 0.

## Expected Outcome
A system that organizes cloud billing information, analyses cloud expenditure, calculates unit economics, and helps monitor unusual cost changes.


## Application Usage Telemetry – Member 3

### Overview

The Application Usage Telemetry pipeline processes application usage events and generates analytics-ready datasets for Daily Active Users (DAU) analysis.

### Source Dataset

`datasets/application usage/application_usage_events.csv`

Source columns:
- `EventDate`
- `UserID`
- `Product`

Only fields available in the original dataset are used. No unsupported activity or usage fields are fabricated.

### Generated Outputs

| File | Description |
|---|---|
| `datasets/application usage/application_usage_user_day.parquet` | One row per user per day |
| `datasets/application usage/application_usage_dau_daily.parquet` | Daily distinct active user count |
| `reports/application_usage/application_usage_quality_report.csv` | Data quality and validation report |

### Data Grain and DAU Calculation

**User-Day Dataset**
- One row per unique user per date.
- Includes `EventDate`, `UserID`, `ProductCount`, and `ProductsUsed`.
- Preserves distinct products used by each user on a given date.

**Daily DAU Dataset**

DAU is calculated as the distinct number of users with usage records on each date.

`DAU = COUNT(DISTINCT UserID) GROUP BY EventDate`

### Execution Instructions

Run from the project root:

```bash
python finopsflow/ingest/application_usage_ingestion.py
```

Required libraries:

```bash
pip install pandas pyarrow
```

### Application Usage Validation Results

| Metric | Result |
|---|---:|
| Source records | 51,000 |
| Distinct users | 2,997 |
| Unique user-date-product records | 42,199 |
| User-day records | 41,278 |
| Daily DAU records | 365 |
| Exact duplicate rows (audit) | 8,801 |
| Repeated user-date rows (audit) | 9,722 |
| Invalid dates | 0 |
| Missing values | 0 |
| Average DAU | 113.09 |
| Minimum DAU | 2 |
| Maximum DAU | 260 |
| Total active user-days | 41,278 |

### Data Quality and Duplicate Handling

- Validates source schema and date values.
- Checks missing and blank values.
- Audits exact duplicate and repeated user-date records.
- Generates one row per user per day.
- Validates DAU aggregation against the user-day dataset.
- Preserves the original CSV source without modifying it.

**Note:** Repeated source records are reported for auditing. Since the source does not contain an event ID or timestamp, repeated user-date records are not automatically treated as invalid events.
