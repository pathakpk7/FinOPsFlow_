# FOCUS Field Mapping Validation

## 1. Introduction

The FinOpsFlow project uses billing data from Amazon Web Services (AWS) and Microsoft Azure. Since each cloud provider uses different billing structures and field names, the project uses FOCUS 1.0 to standardize cost and usage information.

The purpose of this document is to validate the source-to-FOCUS field mappings for AWS and Azure, compare the available source datasets with their FOCUS representations, identify missing or inconsistent fields, and record validation findings.

The validation is based on the supplied AWS CUR 2.0 Parquet file, AWS FOCUS-format datasets, Azure Actual and Amortized Cost datasets, Azure stable FOCUS 1.0 and Azure FOCUS 1.0 Preview datasets, along with the official AWS and Microsoft documentation.

The document distinguishes between:
- Confirmed structural and aggregate checks.
- Mapping rules supported by official documentation.
- Sample-level observations.
- Issues and checks that could not be conclusively verified.

## 2. Datasets Used for Validation

### 2.1 AWS Datasets

| Dataset | Format | Records | Purpose |
|---|---|---:|---|
| `FinOpsFlow_AWS_CUR-00001.snappy.parquet` | Parquet | 163 | AWS CUR 2.0 source dataset |
| `focus_data_table.csv.gz` | GZIP CSV | 5,488,359 | Multi-cloud FOCUS-format dataset |
| `focus_sample_100000.csv.gz` | GZIP CSV | 100,000 | Additional FOCUS sample dataset |

The AWS CUR 2.0 file contains billing information organized into groups such as Bill, Identity, Line Item, Pricing, Product, Reservation and Savings Plans.

The inspected CUR schema includes fields such as:

- `bill_billing_period_start_date`
- `bill_billing_period_end_date`
- `bill_payer_account_id`
- `line_item_line_item_type`
- `line_item_unblended_cost`
- `line_item_net_unblended_cost`
- `line_item_usage_amount`
- `line_item_usage_type`
- `line_item_product_code`
- `line_item_resource_id`
- `pricing_unit`
- `pricing_public_on_demand_cost`
- `reservation_effective_cost`
- `savings_plan_savings_plan_effective_cost`

It also contains nested map fields such as `product`, `discount`, `resource_tags`, `cost_category` and `tags`.

The CUR file contains 163 records. Its product map contains service and product-related keys. The other inspected maps did not contain keys in these 163 records. This observation applies only to the supplied sample.

### 2.2 AWS FOCUS Dataset

The complete `focus_data_table.csv.gz` file was successfully read and its gzip integrity was verified.

Its provider distribution is:

| ProviderName | Records |
|---|---:|
| AWS | 5,181,336 |
| Microsoft | 270,492 |
| Oracle | 36,416 |
| Google Cloud | 115 |
| **Total** | **5,488,359** |

The AWS portion contains 5,181,336 records, and all those records use USD as the billing currency.

The file contains 44 columns, including:

- `BilledCost`
- `EffectiveCost`
- `BillingCurrency`
- `ChargeCategory`
- `ChargePeriodStart`
- `ChargePeriodEnd`
- `ConsumedQuantity`
- `ConsumedUnit`
- `PricingQuantity`
- `PricingUnit`
- `PricingCategory`
- `ProviderName`
- `ServiceName`
- `ResourceId`
- `RegionId`
- `RegionName`
- `Tags`

**Important schema distinction:** This is a multi-cloud FOCUS-format dataset. It does not contain the five AWS-specific extension columns documented for AWS's official FOCUS 1.0 with AWS Columns export. Therefore, it should not be described as an exact copy of that AWS-specific export schema.

AWS documents five additional fields for its FOCUS 1.0 with AWS Columns table:

- `x_CostCategories`
- `x_Discounts`
- `x_Operation`
- `x_ServiceCode`
- `x_UsageType`

These fields are not present in the supplied 44-column FOCUS dataset.

### 2.3 Azure Datasets

| Dataset | Records | Columns | Purpose |
|---|---:|---:|---|
| `EA-Cost-Actual.csv` | 135,253 | 55 | Actual billed cost |
| `EA-Cost-Amortized.csv` | 135,271 | 55 | Amortized cost |
| `EA-Cost-FOCUS_1.0.csv` | 135,272 | 96 | Stable FOCUS 1.0 |
| `EA-Cost-FOCUS_1.0-preview.csv` | 135,272 | 94 | Preview FOCUS dataset |

All four datasets represent Microsoft Enterprise Agreement billing data.

## 3. AWS Field Mapping Validation

### 3.1 Source-to-FOCUS Field Checks

The following mappings were checked against the inspected CUR schema and the official AWS FOCUS 1.0 documentation.

| AWS CUR 2.0 Source Field | FOCUS Field | Validation Status | Notes |
|---|---|---|---|
| `bill_payer_account_id` | `BillingAccountId` | Mapping supported | Account identifier mapping |
| `bill_payer_account_name` | `BillingAccountName` | Mapping supported | Account name mapping |
| `bill_billing_period_start_date` | `BillingPeriodStart` | Mapping supported | Billing-period start |
| `bill_billing_period_end_date` | `BillingPeriodEnd` | Mapping supported | Billing-period end |
| `line_item_currency_code` | `BillingCurrency` | Mapping supported | Billing currency |
| `line_item_line_item_type` | `ChargeCategory` | Derived | Requires charge-type rules |
| `line_item_unblended_cost` | `BilledCost` | Candidate source | Requires line-item and discount rules |
| `line_item_usage_amount` | `ConsumedQuantity` | Candidate source | Usage quantity semantics must be checked |
| `pricing_unit` | `PricingUnit` | Mapping supported | Pricing measurement unit |
| `product_region_code` | `RegionId` | Candidate source | Region identifier |
| `product_location` | `RegionName` | Candidate source | Region display name |
| `line_item_resource_id` | `ResourceId` | Mapping supported | Resource identifier |
| `line_item_product_code` | `ServiceName` | Not a direct rename | Requires service-name transformation |
| `reservation_effective_cost` | `EffectiveCost` | Conditional | Applies to eligible reservation rows |
| `savings_plan_savings_plan_effective_cost` | `EffectiveCost` | Conditional | Applies to eligible Savings Plan rows |

A mapping being supported by the source schema does not automatically mean the transformation has been executed and validated against the FOCUS output.

### 3.2 Cost Mapping Checks

AWS CUR contains several cost-related fields, including:

- `line_item_unblended_cost`
- `line_item_net_unblended_cost`
- `line_item_blended_cost`
- `reservation_effective_cost`
- `savings_plan_savings_plan_effective_cost`

These fields have different cost meanings and must not be treated as interchangeable.

For example:

- Billed cost must follow the applicable invoicing and discount rules.
- Effective cost must account for eligible commitment amortization.
- Reservation and Savings Plan usage require different cost treatment from their purchase and unused commitment records.

A single unconditional mapping from `line_item_unblended_cost` to every FOCUS cost field would be incorrect.

**Validation result:** The relevant source fields are present in the inspected CUR schema, but record-level cost reconciliation against the supplied FOCUS dataset has not been established.

### 3.3 Nested Field Validation

The supplied CUR dataset contains nested maps:

| CUR Map | Observed Result |
|---|---|
| `product` | Contains product and service-related keys |
| `discount` | No keys observed |
| `resource_tags` | No keys observed |
| `cost_category` | No keys observed |
| `tags` | No keys observed |

These observations are limited to the supplied 163 records.

An empty map in this sample does not mean that AWS does not support the corresponding information.

### 3.4 AWS FOCUS Data Observations

The AWS records in `focus_data_table.csv.gz` were inspected separately from the CUR Parquet dataset.

For the AWS subset:

| Validation Check | Result |
|---|---|
| AWS provider records | 5,181,336 |
| Billing currency | USD for all AWS records |
| Missing `BilledCost` values | 0 |
| Missing `EffectiveCost` values | 0 |

Charge category distribution:

| ChargeCategory | Records |
|---|---:|
| Usage | 5,163,211 |
| Credit | 17,334 |
| Tax | 515 |
| Purchase | 276 |

The following aggregate totals were calculated for the AWS records in the supplied FOCUS dataset:

| Cost Field | AWS Aggregate Total (USD) |
|---|---:|
| `BilledCost` | 31,144.927423 |
| `EffectiveCost` | 1,992.280000 |

These totals describe the supplied AWS FOCUS subset only. They have not been reconciled with the 163-record CUR Parquet file.

### 3.5 AWS Validation Limitation

The supplied CUR Parquet file contains 163 records, while the AWS portion of the multi-cloud FOCUS dataset contains 5,181,336 records.

The available evidence does not establish that these files represent the same billing period, account scope or source export.

Therefore:

- Their aggregate cost totals must not be compared as if they were matching datasets.
- Exact record-level reconciliation has not been completed.
- The AWS-specific extension mappings cannot be verified from the 44-column FOCUS file because those five extension fields are absent.

**AWS validation conclusion:** The source schema and FOCUS-format structure have been inspected, and important mapping relationships have been identified. Full source-to-output reconciliation remains unverified.

## 4. Azure Field Mapping Validation

### 4.1 Record Count Validation

| Dataset | Records |
|---|---:|
| Actual Cost | 135,253 |
| Amortized Cost | 135,271 |
| Stable FOCUS 1.0 | 135,272 |
| FOCUS 1.0 Preview | 135,272 |

FOCUS combines actual and amortized cost information into one dataset. Consequently, its record count is higher than either individual source dataset but lower than the sum of the two source record counts.

This is consistent with Microsoft's documented FOCUS export behavior.

### 4.2 Cost Total Validation

The cost totals were calculated from the supplied CSV files.

| Dataset | Cost Field | Total (USD) |
|---|---|---:|
| Actual Cost | `CostInBillingCurrency` | 35,445.859030 |
| Stable FOCUS 1.0 | `BilledCost` | 35,445.859030 |
| FOCUS 1.0 Preview | `BilledCost` | 35,445.859030 |
| Amortized Cost | `CostInBillingCurrency` | 36,040.596125 |
| Stable FOCUS 1.0 | `EffectiveCost` | 36,040.596125 |
| FOCUS 1.0 Preview | `EffectiveCost` | 36,040.596125 |

**Validation result: PASS — aggregate cost consistency.**

The Actual Cost total matches the stable and preview FOCUS `BilledCost` totals within floating-point precision.

The Amortized Cost total matches the stable and preview FOCUS `EffectiveCost` totals within floating-point precision.

This confirms aggregate cost consistency. It does not independently prove that every individual record or field has been mapped correctly.

### 4.3 Charge Type Validation

The source datasets contain the following charge types.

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

The stable FOCUS dataset contains:

| ChargeCategory | Records |
|---|---:|
| Usage | 135,271 |
| Purchase | 1 |

The results are consistent with Microsoft's documented treatment of unused reservation and savings plan commitment records as Usage charges in FOCUS.

The supplied datasets do not contain Refund or RoundingAdjustment records. Therefore, those mappings cannot be tested using these samples.

### 4.4 Pricing Model Validation

The source datasets contain the following pricing models.

| PricingModel | Actual Records | Amortized Records |
|---|---:|---:|
| OnDemand | 134,547 | 134,547 |
| Reservation | 618 | 617 |
| SavingsPlan | 66 | 85 |
| Spot | 22 | 22 |

Microsoft's documented mapping rules are:

| Azure PricingModel | Expected FOCUS PricingCategory |
|---|---|
| OnDemand | Standard |
| Spot | Dynamic |
| Reservation | Committed |
| SavingsPlan | Committed |

Commitment type and category should be used to distinguish reservations from savings plans.

### 4.5 Commitment Discount Validation

The stable FOCUS dataset contains:

| CommitmentDiscountType | Records |
|---|---:|
| Reservation | 618 |
| Savings Plan | 85 |

Commitment status:

| CommitmentDiscountStatus | Records |
|---|---:|
| Used | 683 |
| Unused | 19 |

Detailed cross-check:

| Commitment Type | Used | Unused | Missing Status |
|---|---:|---:|---:|
| Reservation | 617 | 0 | 1 |
| Savings Plan | 66 | 19 | 0 |

The 19 unused records correspond to Savings Plan commitment charges in the supplied dataset.

The commitment fields are present and contain reservation and savings plan information. However, the pricing category results reveal an inconsistency.

### 4.6 Pricing Category Discrepancy

The stable FOCUS dataset contains:

| PricingCategory | Records |
|---|---:|
| Standard | 135,253 |
| Committed | 19 |

Further inspection shows:

- 683 records have `CommitmentDiscountStatus = Used`.
- All 683 of these records have `PricingCategory = Standard`.
- The 19 unused commitment records have `PricingCategory = Committed`.

Microsoft's documented mapping guidance specifies that Reservation and SavingsPlan pricing models should map to `PricingCategory = Committed`.

The supplied stable FOCUS dataset therefore does not consistently reflect the documented pricing category mapping for the 683 used commitment records.

The preview dataset shows a different representation:

| PricingCategory | Records |
|---|---:|
| On-Demand | 134,548 |
| Commitment-Based | 702 |
| Dynamic | 22 |

Its `ChargeSubcategory` contains:

| ChargeSubcategory | Records |
|---|---:|
| On-Demand | 134,569 |
| Used Commitment | 683 |
| Unused Commitment | 19 |

The preview dataset represents the 683 used and 19 unused commitment records under Commitment-Based pricing.

**Validation result: ISSUE IDENTIFIED.**

The stable FOCUS pricing category discrepancy must be investigated before finalizing the normalization rules. It should not be silently corrected or treated as a successful validation.

### 4.7 Empty Field Validation

The following fields are completely empty in both native Azure source datasets:

- `ServiceInfo1`
- `AvailabilityZone`
- `InvoiceSectionId`

The following fields are completely empty in the stable FOCUS dataset:

- `ChargeClass`
- `x_BilledCostInUsd`
- `x_ContractedCostInUsd`
- `x_CustomerId`
- `x_CustomerName`
- `x_EffectiveCostInUsd`
- `x_InvoiceId`
- `x_InvoiceIssuerId`
- `x_ListCostInUsd`
- `x_PartnerCreditApplied`
- `x_PartnerCreditRate`
- `x_ResellerId`
- `x_ResellerName`
- `x_ServicePeriodEnd`
- `x_ServicePeriodStart`
- `x_SkuServiceFamily`
- `x_SkuTier`

The following fields are completely empty in the preview dataset:

- `AvailabilityZone`
- `x_BilledCostInUsd`
- `x_ChargeId`
- `x_CustomerId`
- `x_CustomerName`
- `x_EffectiveCostInUsd`
- `x_InvoiceId`
- `x_InvoiceIssuerId`
- `x_OnDemandCostInUsd`
- `x_PartnerCreditApplied`
- `x_PartnerCreditRate`
- `x_ResellerId`
- `x_ResellerName`
- `x_ServicePeriodEnd`
- `x_ServicePeriodStart`
- `x_SkuServiceFamily`
- `x_SkuTier`

An empty field in the supplied sample does not automatically mean that the field is unsupported. It indicates that no value was populated in the inspected dataset.

### 4.8 Stable and Preview Schema Validation

| Feature | FOCUS 1.0 Preview | Stable FOCUS 1.0 |
|---|---|---|
| Number of columns | 94 | 96 |
| Region representation | `Region` | `RegionId`, `RegionName` |
| Usage quantity | `UsageQuantity` | `ConsumedQuantity` |
| Usage unit | `UsageUnit` | `ConsumedUnit` |
| Commitment classification | `ChargeSubcategory` | `CommitmentDiscountStatus` |
| Correction classification | Not included | `ChargeClass` |
| Pricing category values | On-Demand, Commitment-Based, Dynamic | Standard, Committed |

The stable FOCUS 1.0 dataset is used as the primary schema for the FinOpsFlow project. The preview dataset is retained for comparison and for understanding the changes in field names and value representations.

## 5. Cross-Cloud Validation Summary

The following table summarizes the validation status for both cloud providers.

| Validation Area | AWS | Azure |
|---|---|---|
| Source schema inspection | Completed | Completed |
| FOCUS schema inspection | Completed | Completed |
| Important field availability | Inspected | Inspected |
| Provider and currency checks | Completed for AWS subset | Completed for supplied EA datasets |
| Aggregate cost comparison | Not reconciled with CUR source | Passed |
| Charge classification checks | Sample observations recorded | Partially validated |
| Commitment discount checks | Source fields identified | Validated with discrepancy |
| Empty field analysis | Sample-level | Completed |
| Record-level source-to-FOCUS reconciliation | Not established | Not completed |
| Outstanding issues | Dataset scope and schema differences | Stable pricing category discrepancy |

## 6. Validation Findings

The following findings were identified during validation.

### 6.1 Confirmed Findings

1. The AWS CUR 2.0 source schema contains the billing, line-item, pricing, product and commitment-related source fields required for mapping analysis.
2. The complete AWS FOCUS-format dataset contains 5,488,359 records, including 5,181,336 AWS records.
3. All AWS records in the supplied FOCUS dataset use USD and have populated `BilledCost` and `EffectiveCost` values.
4. The Azure Actual Cost total matches the FOCUS `BilledCost` total.
5. The Azure Amortized Cost total matches the FOCUS `EffectiveCost` total.
6. The Azure stable and preview datasets contain the same aggregate billed and effective cost totals.
7. The Azure stable and preview datasets use different field structures and commitment classifications.
8. The Azure stable dataset has a discrepancy in the pricing category assigned to used commitment records.

### 6.2 Issues Requiring Further Investigation

1. AWS CUR and FOCUS records have not been proven to represent the same billing period and account scope.
2. AWS record-level cost reconciliation remains incomplete.
3. The supplied AWS multi-cloud FOCUS dataset does not contain the five AWS-specific extension fields.
4. The Azure stable FOCUS pricing category discrepancy requires investigation.
5. One Azure reservation record has a commitment type but no commitment status.
6. Refund and rounding adjustment mappings could not be tested because those charge types are absent from the supplied Azure samples.

## 7. Overall Validation Status

| Area | Status |
|---|---|
| AWS CUR schema inspection | Completed |
| AWS FOCUS dataset integrity and provider inspection | Completed |
| AWS field mapping validation | Partially validated |
| AWS record-level cost reconciliation | Not verified |
| Azure source schema inspection | Completed |
| Azure aggregate cost validation | Passed |
| Azure charge and commitment checks | Completed with findings |
| Azure stable and preview comparison | Completed |
| Cross-cloud field validation | Partially validated |

The validation work confirms the major structural relationships and aggregate cost consistency for the supplied Azure datasets. AWS schema and FOCUS-format data have also been inspected, but a complete source-to-output reconciliation has not been established.

The identified Azure commitment pricing discrepancy and the AWS dataset-scope limitation must be addressed before claiming that every field mapping has passed validation.

## 8. Conclusion

The AWS and Azure source datasets provide the information needed to build a standardized cloud cost and usage model using FOCUS 1.0.

The validation confirmed aggregate cost consistency between Azure Actual Cost and FOCUS `BilledCost`, and between Azure Amortized Cost and FOCUS `EffectiveCost`.

The AWS source schema and multi-cloud FOCUS dataset were inspected, including provider distribution, billing currency, cost field availability and charge categories. However, the supplied CUR and FOCUS files have not been established as matching exports, so their record-level cost reconciliation remains incomplete.

The validation also identified a commitment-related pricing category discrepancy in the supplied Azure stable FOCUS dataset.

These findings provide the basis for reviewing and finalizing the normalization rules in the next stage of FinOpsFlow.

## 9. References

1. AWS Documentation – [FOCUS 1.0 with AWS Columns](https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-focus-1-0-aws-columns.html)
2. AWS Documentation – [FOCUS 1.0 with AWS Columns: Conformance](https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-focus-1-0-aws-conformance.html)
3. Microsoft Learn – [Validate FOCUS Data](https://learn.microsoft.com/en-us/cloud-computing/finops/focus/validate)
4. Microsoft Learn – [Update Reports to Use FOCUS Columns](https://learn.microsoft.com/en-us/cloud-computing/finops/focus/mapping)
5. Microsoft Learn – [FOCUS Cost and Usage Details File Schema](https://learn.microsoft.com/en-us/azure/cost-management-billing/dataset-schema/cost-usage-details-focus)
6. FOCUS – [FOCUS 1.0 Specification](https://focus.finops.org/docs/specification/v1-0/)
