# FinOpsFlow — Notebooks

**Last updated:** 16 December 2026  
**Workstream:** Member 2 — Prasoon  
**Current notebook:** `05_data_cleaning.ipynb`

## Purpose

This folder contains the Jupyter notebooks used for dataset inspection, cleaning, validation, and preparation for the FinOpsFlow cloud cost intelligence pipeline.

The current Member 2 work focuses on preparing AWS Cost and Usage Report (CUR) data, validating its financial and usage fields, and investigating its mapping to the FinOps Open Cost and Usage Specification (FOCUS) schema.

## Current notebook

### `05_data_cleaning.ipynb`

This notebook currently contains the AWS CUR and cloud-cost dataset preparation and validation work.

#### Completed work

| Area | Work completed |
|---|---|
| Dataset inspection | Inspected the available datasets and selected the AWS CUR and cloud-cost usage datasets for this analysis. |
| Data cleaning | Cleaned the selected datasets and exported Parquet files. |
| Schema inspection | Generated a consolidated schema report. |
| Missing-value analysis | Generated missing-value reports and reviewed field completeness. |
| Duplicate analysis | Audited exact duplicate rows; no exact duplicate rows were found in the cleaned AWS CUR and cloud-cost usage datasets. |
| Numerical analysis | Generated numerical summaries for relevant numeric fields. |
| Date validation | Validated date fields while excluding numeric financial fields from timestamp parsing. |
| AWS identity intervals | Validated 163 intervals; all were valid, with an average duration of 24 hours. |
| Financial investigation | Reviewed AWS line-item types, currency, billed cost, negative credit values, and cost fields. |
| ChargeCategory | Investigated and mapped AWS Usage, Credit, and Tax line-item types to corresponding FOCUS categories for this dataset. |
| BillingCurrency | Confirmed USD for all 163 AWS CUR records. |
| BilledCost | Investigated `line_item_unblended_cost`; negative values were associated with Credit records and were preserved. |
| ListCost | Compared `pricing_public_on_demand_cost` with the candidate rate-times-quantity calculation. All 140 comparable non-Tax records reconciled within the applied tolerance. |
| ListUnitPrice | Investigated `pricing_public_on_demand_rate`. Usage records have populated rates; Credit rates require semantic caution; Tax rates are missing. |
| Quantity fields | Investigated `line_item_usage_amount` by line-item category and pricing unit. |
| Usage type and unit analysis | Reviewed usage-type-to-pricing-unit combinations. No Usage records had missing usage types or pricing units. |

#### Cleaned dataset outputs

The cleaned Parquet files are stored under:

`datasets/processed/cleaned/`

- `aws_cur_cleaned.parquet`
- `cloud_cost_usage_cleaned.parquet`

Previously recorded dataset sizes:

| Dataset | Rows | Columns |
|---|---:|---:|
| AWS CUR | 163 | 116 |
| Cloud Cost Usage | 66,427 | 11 |

#### Validation and investigation reports

Reports are stored under:

`datasets/processed/reports/`

The notebook has generated reports covering:

- Dataset audit and report inventory
- Schema and missing-value analysis
- Duplicate analysis
- Numerical summaries
- Cost validation
- Date validation
- AWS identity interval validation
- ChargeCategory mapping
- Financial field and currency investigation
- Pricing field inventory and ListCost reconciliation
- Credit pricing investigation
- Quantity and pricing-unit investigation
- Usage-type-to-pricing-unit mapping

The report directory also contains a `notebook_5_audit/` subfolder with the audit outputs generated during the notebook review.

## Important findings and mapping cautions

1. The AWS CUR sample contains 163 records. Mapping conclusions should therefore be described as findings for this dataset, not universal rules for every AWS CUR export.
2. AWS line-item categories in the sample are Usage (113), Credit (27), and Tax (23).
3. The 27 Credit records have zero usage quantity and negative billed costs. Preserve these records and their negative cost values; do not remove them as invalid data.
4. The 23 Tax records have a usage amount of 1 but missing pricing units and pricing rates. Do not interpret that quantity as ordinary consumed usage.
5. The 113 Usage records have positive usage quantities. Keep measurement units such as `GB`, `GB-Mo`, `Bucket-Mo`, `Request`, `Requests`, and `API Requests` distinct until their semantics are confirmed.
6. The `Request` and `Requests` labels have not yet been approved for normalization.
7. `line_item_usage_amount` is a candidate source for FOCUS `ConsumedQuantity`. Its use as `PricingQuantity` remains subject to semantic validation.
8. `pricing_public_on_demand_rate` is not yet approved as `ListUnitPrice` for every charge category. In particular, positive rates on Credit records should not automatically be interpreted as applicable list prices.
9. `pricing_public_on_demand_cost` is a strong dataset-specific candidate for `ListCost`, supported by reconciliation on comparable records. Preserve the distinction between numerical reconciliation and semantic confirmation.
10. `identity_line_item_id` is not unique in this sample. Do not use it alone as a unique row key or deduplicate records by this field.

## Work in progress / next steps

The following work remains before the AWS-to-FOCUS transformation can be considered complete:

1. Complete the pricing-unit normalization assessment and record its outcome.
2. Finalize the semantic decisions for `ConsumedQuantity`, `PricingQuantity`, `ListUnitPrice`, and `ListCost`.
3. Complete the remaining AWS source-to-FOCUS field mappings.
4. Build the AWS-to-FOCUS transformation using documented mapping rules.
5. Validate required FOCUS fields, data types, nullability, allowed values, and financial consistency.
6. Export and inspect the standardized AWS FOCUS output.
7. Document mapping decisions, exceptions, and limitations for the team handoff.

## Reproducibility and data-handling notes

- Run notebook cells in order unless a cell explicitly documents another dependency.
- Keep original source datasets unchanged.
- Write cleaned datasets and generated reports to their designated `datasets/processed/` directories.
- Do not silently fill missing financial or pricing values.
- Do not remove negative Credit costs or deduplicate by a non-unique source identifier.
- Treat all mapping decisions as provisional until their semantic and schema validation is complete.
- Review generated files before staging them in Git; do not commit raw datasets or unrelated temporary files.

## Ownership

**Workstream owner:** Member 2 — Prasoon  
**Repository branch:** `member-2-Prasoon`
