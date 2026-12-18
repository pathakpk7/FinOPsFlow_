# FOCUS Mapping Results

## 1. Introduction

This document records the results of examining the available AWS and Azure billing datasets for the FinOpsFlow project.

The purpose is to assess the available source fields, review their relationship with FOCUS 1.0 fields, compare cost values, and identify mapping differences or data-quality issues.

The results are based on the supplied datasets and the inspections performed during the mapping and validation activities. They do not represent complete end-to-end pipeline validation.

## 2. Dataset Overview

The following datasets were examined.

### 2.1 AWS Datasets

| Dataset | Records | Description |
|---|---:|---|
| AWS CUR 2.0 Parquet sample | 163 | AWS billing and usage records |
| Multi-provider FOCUS dataset | 5,488,359 | FOCUS-format records from multiple cloud providers |

The multi-provider FOCUS dataset contains 44 columns and records from the following providers:

| Provider | Records |
|---|---:|
| AWS | 5,181,336 |
| Microsoft | 270,492 |
| Oracle | 36,416 |
| Google Cloud | 115 |
| **Total** | **5,488,359** |

The AWS CUR sample and the multi-provider FOCUS dataset were inspected separately. Their account scope and billing periods have not been established as matching.

### 2.2 Azure Datasets

| Dataset | Records | Columns |
|---|---:|---:|
| EA Cost Actual | 135,253 | 55 |
| EA Cost Amortized | 135,271 | 55 |
| EA Cost FOCUS 1.0 | 135,272 | 96 |
| EA Cost FOCUS 1.0 Preview | 135,272 | 94 |

The Azure datasets provide actual-cost, amortized-cost, stable FOCUS, and preview FOCUS information for comparison.

## 3. AWS Mapping Results

### 3.1 CUR Schema Inspection

The AWS CUR 2.0 Parquet sample was inspected to identify its available billing fields.

The inspected schema included the following field groups:

- Bill
- Identity
- Line Item
- Pricing
- Product
- Reservation
- Savings Plans

Important fields identified included:

| AWS CUR Field | Information Represented |
|---|---|
| `bill_billing_period_start_date` | Billing period start |
| `bill_billing_period_end_date` | Billing period end |
| `bill_payer_account_id` | Payer account identifier |
| `line_item_currency_code` | Billing currency |
| `line_item_line_item_type` | Type of billing line item |
| `line_item_usage_start_date` | Usage start timestamp |
| `line_item_usage_end_date` | Usage end timestamp |
| `line_item_usage_amount` | Usage quantity |
| `line_item_unblended_cost` | Unblended cost |
| `line_item_blended_cost` | Blended cost |
| `product_servicecode` | Product service code |
| `product_region_code` | Product region code |
| `reservation_effective_cost` | Reservation effective cost |
| `savings_plan_savings_plan_effective_cost` | Savings Plans effective cost |

The source also contains nested information, including product, discount, resource tag, cost category, and tag maps.

### 3.2 Nested Field Observations

In the inspected 163-record CUR sample:

- Product map keys were present.
- The inspected product keys included service name, product name, region, product family, storage class, and usage-related information.
- The discount, resource tags, cost category, and tags maps did not contain keys in the inspected records.

These observations describe the supplied sample only. They do not establish that these fields are universally empty in AWS billing exports.

### 3.3 AWS FOCUS Cost Observations

The AWS subset of the multi-provider FOCUS dataset was examined separately.

| Metric | Observed Result |
|---|---:|
| AWS records | 5,181,336 |
| Billing currency | USD |
| Records with non-null BilledCost | All inspected AWS records |
| Records with non-null EffectiveCost | All inspected AWS records |
| Aggregate BilledCost | 31,144.927423 USD |
| Aggregate EffectiveCost | 1,992.280000 USD |

The AWS ChargeCategory distribution was:

| ChargeCategory | Records |
|---|---:|
| Usage | 5,163,211 |
| Credit | 17,334 |
| Tax | 515 |
| Purchase | 276 |

### 3.4 AWS Mapping Limitations

The inspected AWS CUR Parquet schema did not contain the standardized `cost_analytics_*` cost fields.

Therefore:

- The available CUR sample does not directly establish the correct standardized AWS BilledCost and EffectiveCost calculations.
- `line_item_unblended_cost` must not automatically be treated as BilledCost.
- Reservation and Savings Plans costs require line-item-specific calculation rules.
- The 163-record CUR sample cannot be directly reconciled against the 5,181,336 AWS FOCUS records because matching account scope and billing periods have not been established.

The multi-provider FOCUS dataset also does not contain all five AWS-specific extension fields documented for AWS FOCUS 1.0 with AWS columns:

- `x_CostCategories`
- `x_Discounts`
- `x_Operation`
- `x_ServiceCode`
- `x_UsageType`

Their absence in this dataset should not be interpreted as evidence that AWS does not support these extensions.

## 4. Azure Mapping Results

### 4.1 Actual and Amortized Cost Comparison

The Azure actual and amortized cost datasets were compared with the stable and preview FOCUS datasets.

| Cost Comparison | Source Total | FOCUS Total |
|---|---:|---:|
| Actual CostInBillingCurrency vs Stable FOCUS BilledCost | 35,445.859030 | 35,445.859030 |
| Actual CostInBillingCurrency vs Preview FOCUS BilledCost | 35,445.859030 | 35,445.859030 |
| Amortized CostInBillingCurrency vs Stable FOCUS EffectiveCost | 36,040.596125 | 36,040.596125 |
| Amortized CostInBillingCurrency vs Preview FOCUS EffectiveCost | 36,040.596125 | 36,040.596125 |

The aggregate totals match within floating-point precision.

This supports the aggregate cost relationship between the inspected Azure source datasets and their corresponding FOCUS cost fields.

However, aggregate agreement alone does not prove that every individual source record has been mapped correctly.

### 4.2 Charge Type Comparison

The inspected Azure source datasets contained the following charge types.

**Actual Cost:**

| ChargeType | Records |
|---|---:|
| Usage | 135,252 |
| Purchase | 1 |

**Amortized Cost:**

| ChargeType | Records |
|---|---:|
| Usage | 135,252 |
| UnusedSavingsPlan | 19 |

The stable FOCUS dataset contained:

| ChargeCategory | Records |
|---|---:|
| Usage | 135,271 |
| Purchase | 1 |

The observed results are consistent with the documented treatment of unused commitment charges as Usage, with their unused status represented separately through commitment discount fields.

### 4.3 Pricing Model Comparison

The Azure source pricing model distributions were:

**Actual Cost:**

| PricingModel | Records |
|---|---:|
| OnDemand | 134,547 |
| Reservation | 618 |
| SavingsPlan | 66 |
| Spot | 22 |

**Amortized Cost:**

| PricingModel | Records |
|---|---:|
| OnDemand | 134,547 |
| Reservation | 617 |
| SavingsPlan | 85 |
| Spot | 22 |

The stable FOCUS dataset contained:

| CommitmentDiscountType | Records |
|---|---:|
| Reservation | 618 |
| Savings Plan | 85 |

The observed commitment discount status distribution was:

| CommitmentDiscountStatus | Records |
|---|---:|
| Used | 683 |
| Unused | 19 |

The commitment cross-check showed:

- Reservation: 617 used records, 0 unused records, and 1 record without a commitment status.
- Savings Plan: 66 used records and 19 unused records.

These results show that commitment information is represented in the FOCUS dataset, although the individual status and category values require further checking.

### 4.4 PricingCategory Observation

The stable FOCUS dataset contained:

| PricingCategory | Records |
|---|---:|
| Standard | 135,253 |
| Committed | 19 |

A discrepancy was observed:

- All 683 used commitment records were classified as Standard.
- All 19 unused commitment records were classified as Committed.

Microsoft's documented mapping guidance maps Reservation and SavingsPlan pricing models to Committed.

Therefore, the stable FOCUS result requires further investigation before it can be considered consistent with the documented mapping guidance.

The preview FOCUS dataset used different values:

**PricingCategory:**

| Value | Records |
|---|---:|
| On-Demand | 134,548 |
| Commitment-Based | 702 |
| Dynamic | 22 |

**ChargeSubcategory:**

| Value | Records |
|---|---:|
| On-Demand | 134,569 |
| Used Commitment | 683 |
| Unused Commitment | 19 |

The preview dataset should be evaluated separately because its schema and category labels differ from those of the stable FOCUS dataset.

## 5. Azure Field Availability Observations

During the source schema examination, the following fields were empty in the supplied Actual and Amortized datasets:

- `ServiceInfo1`
- `AvailabilityZone`
- `InvoiceSectionId`

The stable FOCUS dataset also contained empty fields, including `ChargeClass` and several provider-specific extension fields.

These are observations about the supplied datasets. They do not establish that the corresponding information is unsupported by Azure or unavailable in every billing export.

## 6. Stable and Preview FOCUS Schema Differences

The stable and preview FOCUS datasets have different column counts and field names.

Examples identified during inspection include:

| Stable FOCUS Field | Preview Dataset Field / Difference |
|---|---|
| `ConsumerQuantity` | Preview uses `UsageQuantity` |
| `ConsumerUnit` | Preview uses `UsageUnit` |
| `RegionId` and `RegionName` | Preview uses `Region` |

The stable FOCUS dataset contains 96 columns, while the preview dataset contains 94 columns.

The two schemas should not be treated as identical. Field mappings must be checked against the appropriate schema version before combining their data.

## 7. Summary of Mapping Results

| Area | Result | Observation |
|---|---|---|
| AWS CUR schema inspection | Completed | Major billing field groups identified in the supplied sample. |
| AWS FOCUS cost inspection | Completed | BilledCost and EffectiveCost were populated in the inspected AWS subset. |
| AWS source-to-FOCUS reconciliation | Not established | Matching account and billing periods have not been confirmed. |
| Azure actual cost comparison | Aggregate match | Actual source totals matched FOCUS BilledCost totals. |
| Azure amortized cost comparison | Aggregate match | Amortized source totals matched FOCUS EffectiveCost totals. |
| Azure ChargeCategory comparison | Reviewed | Observed categories are consistent with the documented treatment of unused commitments. |
| Azure PricingCategory comparison | Issue identified | Used commitment records in stable FOCUS require investigation. |
| Commitment discount comparison | Reviewed | Reservation and Savings Plan information was identified, with one reservation record missing status. |
| Stable and preview schema comparison | Reviewed | Differences in fields and category labels were identified. |

## 8. Issues Requiring Further Investigation

The following issues remain open:

1. **AWS standardized cost fields:** The inspected CUR sample does not contain the standardized cost analytics fields needed to directly establish the corresponding FOCUS cost calculations.

2. **AWS record reconciliation:** The inspected CUR sample and multi-provider FOCUS dataset have not been established as matching extracts.

3. **AWS extensions:** The five AWS-specific FOCUS extension fields are not present in the inspected multi-provider FOCUS dataset.

4. **Azure PricingCategory:** The stable FOCUS classification of used commitment records differs from Microsoft's documented Reservation and SavingsPlan mapping.

5. **Reservation status:** One reservation record in the observed commitment comparison does not have a commitment status.

6. **Record-level validation:** The Azure aggregate cost matches do not establish one-to-one record mapping.

7. **Schema differences:** Stable and preview FOCUS exports contain different fields and category labels, requiring version-specific handling.

These issues should be investigated during implementation and further validation. They should not be resolved by changing source values without evidence.

## 9. Conclusion

The examination of the supplied AWS and Azure datasets identified the major billing field groups, cost relationships, charge categories, pricing information, and commitment discount fields relevant to FOCUS normalization.

The Azure aggregate cost comparisons showed matching totals between actual cost and BilledCost, and between amortized cost and EffectiveCost, for both stable and preview FOCUS datasets.

The AWS inspection identified the available CUR fields and the cost values in the multi-provider FOCUS dataset. However, direct source-to-output reconciliation has not been established.

The review also identified differences in Azure PricingCategory values, schema variations between stable and preview FOCUS datasets, and limitations in the available AWS source data.

These findings provide a documented basis for the next stages of FinOpsFlow implementation, validation, and integration.

## 10. References

1. FinOps Foundation – FOCUS Specification 1.0:  
   https://focus.finops.org/docs/specification/v1-0/

2. AWS – CUR 2.0 Table Dictionary:  
   https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2.html

3. AWS – FOCUS 1.0 with AWS Columns:  
   https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-focus-1-0-aws-columns.html

4. Microsoft Learn – Validate FOCUS Data:  
   https://learn.microsoft.com/en-us/cloud-computing/finops/focus/validate

5. Microsoft Learn – FOCUS Cost and Usage Details Schema:  
   https://learn.microsoft.com/azure/cost-management-billing/dataset-schema/cost-usage-details-focus
