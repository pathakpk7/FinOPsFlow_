# AWS Billing Dataset

## Source
AWS Cost and Usage Report (CUR 2.0)

## Storage
Originally exported to Amazon S3.

## Billing Details
- Billing Period: December 2026
- Format: Apache Parquet
- Compression: Snappy
- AWS Region: ap-south-1

## Dataset File
FinOpsFlow_AWS_CUR-00001.snappy.parquet

## Project Applications
- AWS billing data ingestion
- Schema inspection
- FOCUS 1.0 normalization
- Cloud cost analytics
- DuckDB integration
- Cost aggregation and reporting

## Data Handling
The original AWS export is retained in S3.
This repository contains a development copy for authorized project members.

## Validation
Schema inspection, record counts, data types and cost-field validation
must be documented before integration.