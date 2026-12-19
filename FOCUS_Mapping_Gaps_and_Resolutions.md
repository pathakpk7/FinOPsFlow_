# FOCUS Mapping Gaps and Resolutions

## 1. Introduction

This document identifies the gaps observed during AWS and Azure billing field mapping for the FinOpsFlow project.

The purpose is to review differences between the available source datasets and the expected FOCUS 1.0 structure, identify the correct mapping approach, and record the resolution or further action required for each issue.

The review is based on the supplied datasets, previous field mapping activities, and available AWS and Microsoft documentation.

A documented resolution rule does not necessarily mean that the corresponding issue has already been corrected in the implementation pipeline.

## 2. AWS Mapping Gaps and Resolutions

### 2.1 Missing Standardized Cost Analytics Fields

**Gap identified:**

The inspected AWS CUR 2.0 Parquet sample did not contain the standardized `cost_analytics_*` fields.

These fields are available in AWS CUR 2.0 when the standardized cost and rate columns option is enabled.

**Resolution:**

- Use `cost_analytics_billed_cost` as the preferred source for FOCUS BilledCost when available.
- Use `cost_analytics_effective_cost` as the preferred source for FOCUS EffectiveCost when available.
- If these fields are unavailable, apply verified AWS line-item-specific cost calculation rules.
- Do not automatically substitute `line_item_unblended_cost` for BilledCost.
- Do not assume that one reservation or Savings Plans cost field represents EffectiveCost for every record.

**Status:** Mapping approach identified; source-data gap remains unresolved.

### 2.2 AWS Source-to-FOCUS Reconciliation

**Gap identified:**

The available AWS CUR sample contains 163 records, whereas the AWS subset of the multi-provider FOCUS dataset contains 5,181,336 records.

The matching account scope and billing periods have not been established.

**Resolution:**

- Obtain source and FOCUS datasets covering the same account scope and billing period.
- Identify suitable record-level matching fields.
- Compare corresponding cost, usage, and billing information.
- Investigate differences before declaring reconciliation successful.

**Status:** Pending matching source data and record-level validation.

### 2.3 AWS Provider-Specific Extensions

**Gap identified:**

The inspected multi-provider FOCUS dataset does not contain the five AWS-specific extension fields documented for AWS FOCUS 1.0 with AWS columns:

- `x_CostCategories`
- `x_Discounts`
- `x_Operation`
- `x_ServiceCode`
- `x_UsageType`

**Resolution:**

- Preserve relevant AWS-specific information when available.
- Retain provider-specific fields as extensions where required.
- Use the appropriate AWS FOCUS export if these extension fields are required.
- Do not treat their absence in the supplied multi-provider dataset as proof that AWS does not support them.

**Status:** Handling approach identified; availability in the supplied export remains a limitation.

### 2.4 AWS Nested Fields

**Gap identified:**

In the inspected 163-record CUR sample, the discount, resource tags, cost category, and tags maps did not contain keys.

**Resolution:**

- Preserve nested fields when populated.
- Extract relevant key-value information during normalization.
- Handle empty maps without inventing values.
- Recheck these fields when additional AWS records become available.

**Status:** Sample observation documented; broader availability requires further validation.

## 3. Azure Mapping Gaps and Resolutions

### 3.1 PricingCategory Discrepancy

**Gap identified:**

The inspected stable Azure FOCUS dataset contained:

- 683 used commitment records classified as Standard.
- 19 unused commitment records classified as Committed.

However, Microsoft's documented mapping guidance specifies:

| Azure PricingModel | Expected FOCUS PricingCategory |
|---|---|
| OnDemand | Standard |
| Spot | Dynamic |
| Reservation | Committed |
| SavingsPlan | Committed |

FOCUS uses CommitmentDiscountType to distinguish Reservation and Savings Plan commitments.

**Resolution:**

- Apply the documented pricing-category mapping when deriving FOCUS output from source billing data.
- Use CommitmentDiscountType to distinguish the commitment type.
- Investigate why the supplied stable FOCUS dataset classifies used commitment records as Standard.
- Compare the corresponding source records and exported FOCUS records before changing any values.

**Status:** Expected mapping identified; discrepancy in the supplied stable FOCUS dataset remains unresolved.

### 3.2 Missing Reservation Commitment Status

**Gap identified:**

The commitment cross-check identified one reservation record without a commitment status.

The observed distribution was:

| Commitment Type | Used | Unused | Missing Status |
|---|---:|---:|---:|
| Reservation | 617 | 0 | 1 |
| Savings Plan | 66 | 19 | 0 |

**Resolution:**

- Check the corresponding source billing record.
- Determine whether the commitment status can be established from the source information.
- Preserve null when the status cannot be determined.
- Do not automatically classify a missing status as Used or Unused.

**Status:** Pending source-record investigation.

### 3.3 Actual and Amortized Cost Handling

**Gap identified:**

Actual and amortized costs represent different cost calculations and must not be compared against the wrong FOCUS cost field.

**Resolution:**

Apply the following mapping:

| Azure Source | FOCUS Field |
|---|---|
| Actual CostInBillingCurrency | BilledCost |
| Amortized CostInBillingCurrency | EffectiveCost |

The supplied dataset comparison showed:

| Comparison | Source Total | FOCUS Total |
|---|---:|---:|
| Actual Cost vs Stable FOCUS BilledCost | 35,445.859030 | 35,445.859030 |
| Amortized Cost vs Stable FOCUS EffectiveCost | 36,040.596125 | 36,040.596125 |

The aggregate totals match within floating-point precision.

**Status:** Aggregate cost comparison completed successfully. Record-level validation remains outstanding.

### 3.4 Refund and Charge Category Handling

**Gap identified:**

Refunds must not automatically be classified as Purchase charges.

**Resolution:**

Follow Microsoft's documented mapping:

- Refund records should have `ChargeClass = Correction`.
- The corresponding individual charge category should be retained.
- Purchase records should be mapped according to the documented Purchase rules and commitment-purchase exceptions.
- RoundingAdjustment should map to `ChargeCategory = Adjustment`.
- UnusedReservation and UnusedSavingsPlan should be represented as Usage charges with their unused commitment information recorded separately.

**Status:** Mapping rules identified; implementation-level validation remains outstanding.

### 3.5 ConsumedQuantity and PricingQuantity Differences

**Gap identified:**

Azure source Quantity does not necessarily equal both FOCUS ConsumedQuantity and PricingQuantity.

Differences may occur because of unit conversions and pricing block sizes.

**Resolution:**

- Map Quantity to ConsumedQuantity when the usage meaning and units are compatible.
- Derive PricingQuantity using the applicable pricing unit and pricing block size.
- Preserve the distinction between consumed quantity and pricing quantity.
- Validate unit conversions before comparing quantities.

**Status:** Mapping approach identified; record-level quantity validation remains outstanding.

### 3.6 Stable and Preview FOCUS Schema Differences

**Gap identified:**

The supplied stable and preview FOCUS datasets contain different schemas.

Examples include:

| Stable FOCUS | Preview FOCUS |
|---|---|
| ConsumerQuantity | UsageQuantity |
| ConsumerUnit | UsageUnit |
| RegionId and RegionName | Region |

The stable dataset contains 96 columns, while the preview dataset contains 94 columns.

**Resolution:**

- Use the stable FOCUS 1.0 schema as the target for this project.
- Treat preview data as a separate schema version.
- Maintain version-specific mappings when preview data is examined.
- Do not combine fields solely because their names appear similar; verify their definitions and meanings.

**Status:** Schema differences identified; version-specific handling required during implementation.

## 4. Summary of Mapping Gap Status

| No. | Mapping Gap | Resolution Identified | Current Status |
|---|---|---|---|
| 1 | Missing AWS standardized cost fields | Use standardized cost fields or verified line-item-specific calculations | Pending |
| 2 | AWS source-to-FOCUS reconciliation | Match account scope and billing periods, then validate records | Pending |
| 3 | AWS-specific extension fields | Preserve supported provider-specific information | Partially addressed |
| 4 | Empty AWS nested maps | Preserve values when available and validate additional records | Pending |
| 5 | Azure PricingCategory discrepancy | Follow documented pricing model mapping and investigate supplied output | Pending |
| 6 | Missing reservation status | Check source record; retain null if unknown | Pending |
| 7 | Azure actual and amortized cost handling | Use BilledCost and EffectiveCost respectively | Aggregate comparison completed |
| 8 | Refund and charge category handling | Apply ChargeClass and ChargeCategory rules correctly | Rules identified |
| 9 | Quantity differences | Separate consumed and pricing quantities | Rules identified |
| 10 | Stable and preview schema differences | Use version-specific field mappings | Rules identified |

## 5. Actions Required for Further Resolution

The following actions are required to close the remaining gaps:

1. Obtain an AWS CUR 2.0 export with standardized cost and rate columns, if available.
2. Confirm matching account scope and billing periods for AWS source and FOCUS datasets.
3. Perform record-level AWS cost and usage reconciliation.
4. Investigate the Azure used-commitment PricingCategory discrepancy.
5. Inspect the Azure reservation record with missing commitment status.
6. Validate Azure quantity and pricing-unit conversions.
7. Confirm that the implementation uses the stable FOCUS 1.0 schema consistently.
8. Coordinate with the ingestion and normalization team members to verify that the identified mapping rules are applied correctly.

## 6. Conclusion

The mapping gap review identified several differences between the available AWS and Azure billing datasets and the expected FOCUS 1.0 mappings.

The expected handling for AWS standardized costs, Azure pricing categories, commitment information, refunds, quantities, and schema differences has been documented.

The Azure aggregate cost comparisons have already shown matching totals, while AWS source-to-FOCUS reconciliation and several Azure record-level discrepancies still require investigation.

These findings provide a clear list of mapping corrections and validation activities for the next stages of FinOpsFlow development.

## 7. References

1. FinOps Foundation – FOCUS Specification 1.0:  
   https://focus.finops.org/docs/specification/v1-0/

2. AWS – CUR 2.0 Cost Analytics Columns:  
   https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-cost-analytics.html

3. AWS – FOCUS 1.0 with AWS Columns:  
   https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-focus-1-0-aws-columns.html

4. Microsoft Learn – Validate FOCUS Data:  
   https://learn.microsoft.com/en-us/cloud-computing/finops/focus/validate

5. Microsoft Learn – FOCUS Cost and Usage Details Schema:  
   https://learn.microsoft.com/azure/cost-management-billing/dataset-schema/cost-usage-details-focus
