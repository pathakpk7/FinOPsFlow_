# FinOpsFlow – dbt Analytics and Unit Economics Methodology

## 1. Overview

This documentation describes the dbt analytics models developed for the FinOpsFlow project.

The dbt layer transforms AWS and Azure billing data into standardized analytical models and combines synthetic billing data with Daily Active Users (DAU) data to calculate cost per active user.

The project uses:
- dbt Core for data transformation and testing.
- DuckDB as the analytical database.
- Parquet and CSV files as input datasets.
- SQL models for staging, intermediate transformations, and analytical reporting.

## 2. Data Sources

### 2.1 AWS Billing Data
- Source: `aws_focus_transformed.parquet`
- Records: 163
- Contains standardized AWS billing information.
- Used for provider, service, account, and daily cost analysis.

### 2.2 Azure Billing Data
- Source: `azure_focus_1_0_schema_aligned.parquet`
- Records: 135,272
- Contains Azure billing information aligned with the common FOCUS schema.
- Used for provider, service, account, and daily cost analysis.

### 2.3 Application Usage Data
Two Parquet datasets were used:
- `application_usage_user_day.parquet`
- `application_usage_dau_daily.parquet`

The daily DAU dataset contains 365 records covering January 1 to December 31, 2025.

### 2.4 Synthetic Billing Data
- Source: `synthetic_billing.csv`
- Used for the cost-per-active-user calculation.
- The validated overlapping period with DAU data is December 10–31, 2025.
- Contains 660 billing records across 22 dates.

The synthetic billing dataset was used because the AWS and Azure FOCUS datasets do not cover the same period as the 2025 DAU data.

## 3. dbt Model Architecture

The dbt project follows three transformation layers.

### 3.1 Staging Layer

Staging models prepare source datasets by selecting relevant columns and standardizing data types.

Models:
- `stg_aws_billing`
- `stg_azure_billing`
- `stg_synthetic_billing`
- `stg_application_usage_user_day`
- `stg_application_usage_dau_daily`

The AWS and Azure staging models produce a common set of 20 analytical columns.

### 3.2 Intermediate Layer

**Model: `int_cloud_billing`**

- Combines standardized AWS and Azure billing records using UNION ALL.
- Maintains the source provider for each record.
- Derives `charge_date` using the charge period start, falling back to the billing period start when necessary.
- Preserves the original billing records for downstream analysis.

Total combined records: 135,435.

### 3.3 Marts Layer

The marts layer contains analytical models for reporting and unit economics.

| Model | Purpose | Grain |
|---|---|---|
| `fct_daily_cloud_cost` | Daily billing cost aggregation | Charge date and currency |
| `fct_provider_cost` | Cost comparison by provider | Provider, provider name and currency |
| `fct_service_cost` | Cost analysis by service | Provider, service category and service name |
| `fct_account_cost` | Cost analysis by billing account | Provider and account dimensions |
| `fct_daily_active_users` | Daily active user metrics | Activity date |
| `fct_cost_per_user` | Daily cost per active user | Usage date |

## 4. Unit Economics Methodology

### 4.1 Objective

The objective is to calculate the daily cloud cost associated with each active user.

### 4.2 Input Datasets

The calculation uses:
- Synthetic billing data from December 10–31, 2025.
- Daily Active Users data for the same dates.

The two datasets share 22 matching dates.

### 4.3 Transformation Logic

First, billing records are grouped by usage date.

For each date, the model calculates:
- Total cost.
- Total credits, retained separately.
- Number of billing records.

The daily billing results are then joined with the DAU model using the matching date.

### 4.4 Formula

**Cost per Active User = Total Daily Cost / Daily Active Users**

The model uses `NULLIF` to prevent division by zero.

### 4.5 Output Model

**Model:** `fct_cost_per_user`

Output columns:
- `usage_date`
- `total_cost`
- `total_credits`
- `billing_record_count`
- `daily_active_users`
- `cost_per_active_user`

### 4.6 Validated Results

| Metric | Result |
|---|---:|
| Billing records | 660 |
| Matching dates | 22 |
| Total cost | 21,369.21 |
| Total credits | 149.38 |
| Total active user-days | 4,841 |
| Average weighted cost per active user-day | 4.414214 |

The weighted ratio is calculated as total cost divided by total active user-days.

**Note:** The synthetic billing source does not specify a currency or cost unit. Therefore, the result is expressed as a cost ratio, not as a confirmed USD amount.

Credits are retained separately because their sign and accounting treatment have not been confirmed.

## 5. Data Validation and Testing

dbt schema tests and custom SQL tests were implemented.

### 5.1 Schema Tests

Tests include:
- NOT NULL checks on important fields.
- Unique date checks for daily DAU and cost-per-user models.
- Required values in analytical models.


### 5.2 Custom SQL Tests

Four custom SQL tests were implemented:

1. `assert_cost_per_user_calculation`
   - Validates the cost-per-active-user formula.
   - Checks that DAU is positive.

2. `assert_cost_per_user_billing_reconciliation`
   - Compares daily billing totals and record counts with the cost-per-user output.
   - Checks that no billing dates are missing.

3. `assert_daily_cloud_cost_unique_grain`
   - Checks that daily cloud cost has no duplicate date-and-currency combinations.

4. `assert_focus_semantic_compliance`
   - Validates the required FOCUS billing semantics.



### 5.3 Validation Results

The latest dbt build completed successfully:

- Total models: 12
- Data tests: 48 passed
- Warnings: 0
- Errors: 0
- Skipped: 0
- Total successful build operations: 60

All staging, intermediate, and mart models were created successfully.

Billing reconciliation confirmed that the Azure source files match their corresponding DuckDB tables:

- **Azure actual (`azure_cross_cloud`):** 135,253 rows; BilledCost = 35,445.86; EffectiveCost = 35,445.86.
- **Azure amortized (`azure_amortized_aligned`):** 135,271 rows; BilledCost = 36,040.60; EffectiveCost = 36,040.60.

The actual and amortized datasets represent different cost treatments and are kept separate. Only the actual Azure dataset is included in `focus_unified`.

The AWS cross-cloud sample contains 163 records with very small net cost values, resulting in an approximately zero total. It should not be treated as representative cloud spending.

See `finopsflow/olap/results/reconciliation.md` for the detailed source-to-table validation results.


## 6. Important Data Limitations

1. AWS and Azure FOCUS billing datasets cover different periods from the 2025 DAU dataset.
2. Therefore, FOCUS billing records are not directly joined with 2025 DAU for the cost-per-user calculation.
3. Synthetic billing data is used for the validated 22-day unit economics calculation.
4. The currency and cost unit of the synthetic billing data are unspecified.
5. Credits are retained separately until their accounting treatment is confirmed.
6. Source file paths currently use the GitHub Codespaces workspace location and may need adjustment for other environments.

## 7. Conclusion

The dbt analytics layer successfully standardizes AWS and Azure billing data, creates provider-, service-, account-, and daily-level cost models, and integrates application usage metrics.

The cost-per-active-user model uses a validated overlapping period between synthetic billing and DAU datasets. Data reconciliation and dbt testing confirm that the implemented transformations are working as expected.

This provides a foundation for cloud cost analysis and unit economics reporting in the FinOpsFlow project.