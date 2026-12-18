# FOCUS Normalization Rules Review

## 1. Introduction

The FinOpsFlow project combines billing data from Amazon Web Services (AWS) and Microsoft Azure. Since each cloud provider uses different billing structures, field names, cost calculations, and pricing models, the data must be normalized into a common format.

The project uses the FinOps Open Cost and Usage Specification (FOCUS) 1.0 as its target standard.

This document reviews the normalization rules required to convert AWS and Azure billing data into a consistent FOCUS-based structure. It also records observations and issues identified during the examination of the available datasets.

This document describes the proposed normalization rules. It does not claim that the complete normalization pipeline has already been implemented or validated.

## 2. Objectives of Normalization

The main objectives are:

- Standardize AWS and Azure billing fields into a common structure.
- Apply consistent cost and pricing definitions.
- Normalize billing periods, charge periods, and currency values.
- Classify charges using FOCUS categories.
- Preserve commitment discount information.
- Handle missing, null, and inconsistent values carefully.
- Maintain provider-specific information wherever required.
- Support reliable cost analysis across cloud providers.

## 3. Overall Normalization Workflow

The proposed workflow consists of the following stages:

1. **Data ingestion:** Read AWS CUR 2.0 and Azure cost and usage datasets.
2. **Schema inspection:** Identify source columns, data types, and available fields.
3. **Field mapping:** Match source fields with their corresponding FOCUS fields.
4. **Value normalization:** Standardize dates, currencies, numeric values, and categories.
5. **Cost normalization:** Derive BilledCost and EffectiveCost using the correct provider-specific rules.
6. **Data validation:** Check required fields, null values, data types, and cost calculations.
7. **Output generation:** Produce a consistent FOCUS-based dataset while retaining required provider-specific information.

## 4. Common Field Normalization Rules

### 4.1 Billing Account Information

Billing account identifiers and names should be mapped to the corresponding FOCUS fields.

| FOCUS Field | Normalization Rule |
|---|---|
| BillingAccountId | Map the provider's billing account identifier. |
| BillingAccountName | Map the billing account name when available. |
| SubAccountId | Map the relevant account, subscription, or resource grouping identifier where applicable. |
| SubAccountName | Map the corresponding account or subscription name when available. |

AWS account identifiers and Azure subscription identifiers should not be treated as identical types of identifiers. Their original meaning must be preserved.

### 4.2 Billing Period and Charge Period

FOCUS distinguishes between the billing period and the charge period.

- `BillingPeriodStart` represents the inclusive start of the billing period.
- `BillingPeriodEnd` represents the exclusive end of the billing period.
- `ChargePeriodStart` represents the inclusive start of the charge period.
- `ChargePeriodEnd` represents the exclusive end of the charge period.

For Azure, the Microsoft mapping guidance specifies converting `BillingPeriodEndDate` by adding one day to obtain the exclusive `BillingPeriodEnd`.

For AWS, the available billing period start and end timestamps should be mapped according to their actual meanings and checked for the required FOCUS boundary convention.

Date conversions must preserve the original timezone and timestamp meaning. Dates should not be modified without confirming the source field's semantics.

### 4.3 Currency

- `BillingCurrency` should contain the currency in which the charge is billed.
- `PricingCurrency` should contain the currency used for pricing when available.
- Currency values should use standardized currency codes.
- Numeric costs must not be combined across different currencies without an appropriate exchange-rate conversion.

### 4.4 Numeric Data Types

Cost, price, and quantity fields should be converted into suitable numeric types.

- Cost and price values should use decimal-compatible numeric handling.
- Quantities should be stored using numeric types that preserve fractional values.
- Null values must remain distinguishable from zero.
- Rounding should be applied only at the appropriate reporting or presentation stage.

## 5. Cost Normalization

Cost normalization is one of the most important parts of FOCUS conversion because BilledCost and EffectiveCost represent different cost concepts.

### 5.1 BilledCost

`BilledCost` represents the charge that serves as the basis for invoicing. It includes applicable reduced rates and discounts but excludes the amortization of purchases paid to cover future eligible charges.

For Azure:

- Actual-cost `CostInBillingCurrency` maps to FOCUS `BilledCost`.
- BilledCost should be validated against the actual-cost dataset, not the amortized-cost dataset.

For AWS:

- The preferred source is `cost_analytics_billed_cost` when the CUR 2.0 export is configured to include standardized cost and rate columns.
- AWS documents this field as the invoicing-basis cost, including applicable discounts and reduced rates.
- If this field is unavailable in the supplied CUR dataset, another cost field must not automatically be treated as an equivalent replacement.

In particular, `line_item_unblended_cost` must not be assumed to represent FOCUS BilledCost in every situation.

### 5.2 EffectiveCost

`EffectiveCost` represents cost after applicable reduced rates and discounts, including the amortization of relevant upfront or recurring purchases.

For Azure:

- Amortized-cost `CostInBillingCurrency` maps to FOCUS `EffectiveCost`.
- EffectiveCost should be validated against the amortized-cost dataset.

For AWS:

- When available, `cost_analytics_effective_cost` provides the standardized effective cost.
- AWS calculates this field using different rules for different line-item types.
- For example, usage, Savings Plans-covered usage, discounted reservation usage, recurring fees, taxes, credits, and refunds can have different source calculations.

Therefore, AWS EffectiveCost must be derived using the correct line-item-specific rules. A single reservation or Savings Plans field must not be applied to every row.

### 5.3 Difference Between BilledCost and EffectiveCost

| Field | Meaning |
|---|---|
| BilledCost | Cost serving as the basis for invoicing. |
| EffectiveCost | Cost including applicable amortization of relevant purchases. |

These fields are not interchangeable.

A dataset should be validated against the corresponding actual or amortized source. Comparing BilledCost with amortized costs, or EffectiveCost with actual costs, can produce misleading results.

### 5.4 Cost Validation

The following checks should be performed:

- Check that cost fields contain valid numeric values.
- Check that the billing currency is available.
- Compare Azure BilledCost totals with actual-cost totals.
- Compare Azure EffectiveCost totals with amortized-cost totals.
- Validate AWS cost fields using the applicable AWS standardized cost definitions.
- Investigate unexpected differences rather than automatically modifying values.

Aggregate cost agreement is useful for validation, but it does not by itself prove that every individual source record has been mapped correctly.

## 6. ChargeCategory Normalization

`ChargeCategory` classifies a charge according to the nature of how it is billed.

FOCUS 1.0 defines the following allowed values:

| FOCUS ChargeCategory | Meaning |
|---|---|
| Usage | Charges based on consumed services or resources. |
| Purchase | Charges for services or resources purchased upfront or on a recurring basis. |
| Tax | Applicable taxes. |
| Credit | Credits granted by the provider. |
| Adjustment | Charges that do not fall into the other categories. |

### 6.1 Azure ChargeType Mapping

The following mappings follow Microsoft's FOCUS validation guidance.

| Azure ChargeType | FOCUS Normalization |
|---|---|
| Usage | ChargeCategory = Usage |
| UnusedReservation | ChargeCategory = Usage; CommitmentDiscountStatus = Unused; CommitmentDiscountType = Reservation |
| UnusedSavingsPlan | ChargeCategory = Usage; CommitmentDiscountStatus = Unused; CommitmentDiscountType = Savings Plan |
| Purchase | Generally ChargeCategory = Purchase, subject to Microsoft's documented commitment-purchase exceptions |
| Refund | ChargeClass = Correction; ChargeCategory remains the corresponding individual charge category |
| RoundingAdjustment | ChargeCategory = Adjustment |

**Important:** A refund must not automatically be mapped to `ChargeCategory = Purchase`. FOCUS identifies refunds through `ChargeClass = Correction` and retains the appropriate charge category, such as Usage or Purchase.

Microsoft also documents special handling for commitment purchases, including Azure Savings Plan for Compute and Azure Reservations. These cases must follow the provider's specific mapping guidance rather than a blanket Purchase rule.

### 6.2 AWS ChargeCategory Mapping

AWS line-item types must be evaluated according to their billing meaning.

The mapping should distinguish:

- Resource usage charges.
- Purchase and commitment-related charges.
- Taxes.
- Credits.
- Adjustments and corrections.

The AWS line-item type should not be mapped using a simple name-based assumption. Each relevant line-item type must be checked against its billing semantics and the FOCUS category definitions.

## 7. PricingCategory Normalization

`PricingCategory` identifies the pricing model applicable to a charge.

FOCUS 1.0 supports the following values:

- Standard
- Committed
- Dynamic
- Other

### 7.1 Azure PricingModel Mapping

Microsoft documents the following mappings:

| Azure PricingModel | FOCUS PricingCategory |
|---|---|
| OnDemand | Standard |
| Spot | Dynamic |
| Reservation | Committed |
| SavingsPlan | Committed |

The `CommitmentDiscountType` field should be used to distinguish Reservation and Savings Plan commitments.

### 7.2 AWS PricingCategory

AWS pricing information must be evaluated using the available pricing and line-item fields.

Possible classifications include:

- Standard for applicable standard or on-demand pricing.
- Committed for charges subject to applicable commitment-based pricing.
- Dynamic for applicable dynamic pricing models, such as spot pricing.
- Other when the pricing model cannot be represented by the other categories and the FOCUS definition permits it.

The mapping must consider the actual pricing model and whether a commitment applies. The presence of a reservation or Savings Plans field alone is not sufficient to classify every associated row as Committed.

### 7.3 Azure Dataset Observation

During the examination of the supplied Azure datasets, a difference was observed between the stable FOCUS export and the documented Microsoft mapping guidance.

In the supplied stable FOCUS dataset:

- The PricingCategory distribution showed Standard for 135,253 records and Committed for 19 records.
- The 683 used commitment records were classified as Standard.
- The 19 unused commitment records were classified as Committed.

However, Microsoft's mapping guidance specifies Reservation and SavingsPlan pricing models as Committed.

This difference is recorded as an observation requiring further investigation. The supplied dataset should not be silently modified to make its values match the expected mapping.

The preview FOCUS dataset uses different pricing-category labels, so it should be evaluated separately from the stable FOCUS 1.0 dataset.

## 8. Quantity and Unit Normalization

FOCUS distinguishes between consumed quantity and pricing quantity.

| FOCUS Field | Meaning |
|---|---|
| ConsumedQuantity | Quantity of a resource or service consumed, based on ConsumedUnit. |
| ConsumedUnit | Unit used to measure consumption. |
| PricingQuantity | Quantity used for pricing, based on PricingUnit. |
| PricingUnit | Unit used by the provider to determine prices. |

For Azure:

- The source `Quantity` can be used to derive `ConsumedQuantity` when the source unit and usage semantics are compatible.
- `PricingQuantity` must be derived according to the pricing unit and applicable pricing block size.
- The two quantities must not automatically be treated as identical.
- Microsoft's guidance notes that quantities can differ because of unit conversions and pricing block sizes.

For AWS:

- Usage amounts and pricing units should be evaluated using the relevant CUR fields.
- `line_item_usage_amount` may contribute to consumed quantity when its semantics and unit are appropriate.
- Pricing quantity must be determined using the pricing rules and pricing unit.
- Pricing quantity must not be assumed to equal usage amount in every case.

Quantity and unit conversions should be documented and validated before aggregation.

## 9. Commitment Discount Normalization

Commitment discounts include pricing arrangements such as reservations and Savings Plans.

FOCUS represents commitment information through separate fields.

| FOCUS Field | Purpose |
|---|---|
| CommitmentDiscountId | Identifier of the commitment-based discount. |
| CommitmentDiscountName | Name of the commitment-based discount. |
| CommitmentDiscountType | Type of commitment discount. |
| CommitmentDiscountStatus | Indicates whether the commitment discount is Used or Unused. |
| CommitmentDiscountCategory | Indicates whether the commitment is based on usage quantity or spend. |

For Azure:

- `BenefitId` should be preferred for mapping to `CommitmentDiscountId`, because it can include both reservations and Savings Plans.
- `BenefitName` can be used for `CommitmentDiscountName` when available.
- `UnusedReservation` should be represented using `CommitmentDiscountStatus = Unused` and `CommitmentDiscountType = Reservation`.
- `UnusedSavingsPlan` should be represented using `CommitmentDiscountStatus = Unused` and `CommitmentDiscountType = Savings Plan`.
- Used and unused commitment information should be preserved separately.

For AWS:

- Reservation and Savings Plans fields should be examined to identify the applicable commitment.
- Commitment identifiers, names, types, and effective costs should be mapped only when the source information supports them.
- Reservation and Savings Plans costs must be handled according to the relevant line-item type and amortization rules.

Missing commitment information must not be filled with invented identifiers or assumed values.

## 10. Resource and Service Normalization

Resource and service information should be mapped into common FOCUS fields wherever possible.

| FOCUS Field | Purpose |
|---|---|
| ProviderName | Cloud provider that made the resource or service available. |
| PublisherName | Entity that produced the purchased service or resource. |
| ServiceName | Name of the service being charged. |
| ServiceCategory | High-level classification of the service. |
| ResourceId | Provider-assigned resource identifier. |
| ResourceName | Display name of the resource. |
| ResourceType | Type of resource. |
| RegionId | Identifier of the region. |
| RegionName | Name of the region. |

AWS product information and Azure service and resource information should be mapped based on their actual meanings.

Provider-specific identifiers should be preserved where possible. Resource identifiers should not be changed simply to make the two providers' formats look identical.

Service categories should be assigned using a consistent classification approach. If a category cannot be determined reliably, it should remain unresolved rather than being guessed.

## 11. Tags and Provider-Specific Fields

AWS and Azure may provide additional billing information that does not have a direct common FOCUS equivalent.

Examples include:

- AWS resource tags and cost categories.
- AWS product and usage information.
- Azure benefit information.
- Azure provider-specific billing and pricing fields.

The following rules should be followed:

1. Preserve useful provider-specific fields.
2. Map fields to standard FOCUS columns only when their meanings match.
3. Retain additional fields as provider-specific extensions where appropriate.
4. Do not discard information merely because it has no direct common FOCUS equivalent.
5. Preserve the original source information needed for traceability.

AWS's official FOCUS 1.0 with AWS columns export includes five AWS-specific extension fields:

- `x_CostCategories`
- `x_Discounts`
- `x_Operation`
- `x_ServiceCode`
- `x_UsageType`

These extensions should not be assumed to exist in every AWS CUR export or every FOCUS dataset.

## 12. Data Quality and Validation Rules

The following checks should be performed before considering the normalized dataset reliable.

### 12.1 Schema Validation

- Check that required FOCUS columns are present.
- Check that field names and data types are consistent.
- Check that provider-specific fields are retained where needed.

### 12.2 Null Validation

- Identify missing values in mandatory fields.
- Preserve null values where the FOCUS specification permits them.
- Do not replace missing values with zero unless the field's meaning and business rules justify it.

### 12.3 Cost Validation

- Validate BilledCost and EffectiveCost separately.
- Check currency consistency.
- Compare Azure actual and amortized totals against their corresponding FOCUS cost fields.
- Investigate unexplained differences in cost calculations.

### 12.4 Date Validation

- Check billing-period start and end dates.
- Confirm exclusive end-date handling.
- Check that charge-period timestamps are valid.
- Avoid changing timestamps without understanding their original timezone.

### 12.5 Category Validation

- Confirm that ChargeCategory values belong to the FOCUS 1.0 allowed values.
- Confirm that PricingCategory values belong to the supported FOCUS values.
- Check that corrections and refunds are represented correctly.
- Validate commitment discount status and type.

### 12.6 Quantity Validation

- Check numeric quantity values.
- Confirm that units are compatible before comparing or aggregating quantities.
- Validate pricing quantities separately from consumed quantities.
- Check applicable unit-price and cost relationships.

## 13. Handling Missing and Inconsistent Data

Not every source field will contain a value for every record.

The following approach should be used:

- Preserve null values when they are permitted by the FOCUS specification.
- Record missing mandatory values as validation issues.
- Avoid inventing identifiers, names, prices, or quantities.
- Retain original provider fields for traceability.
- Document any transformation or calculation applied.
- Investigate differences between source data and expected FOCUS mappings.
- Do not treat an empty field in a sample dataset as proof that the provider never supports that field.

Any unresolved mapping should be recorded clearly and reviewed before being used in analytical calculations.

## 14. Proposed Normalized Data Structure

The normalized output should contain the common FOCUS fields required for cost and usage analysis, including:

- ProviderName
- BillingAccountId
- BillingAccountName
- BillingCurrency
- BillingPeriodStart
- BillingPeriodEnd
- ChargePeriodStart
- ChargePeriodEnd
- ChargeCategory
- ChargeClass
- BilledCost
- EffectiveCost
- PricingCategory
- PricingQuantity
- PricingUnit
- ConsumedQuantity
- ConsumedUnit
- CommitmentDiscountId
- CommitmentDiscountName
- CommitmentDiscountType
- CommitmentDiscountStatus
- ServiceName
- ServiceCategory
- ResourceId
- ResourceName
- ResourceType
- RegionId
- RegionName
- Tags

The final schema must follow the FOCUS 1.0 specification, including its required columns, data types, allowed values, and nullability rules. The list above is a summary of important fields, not a complete replacement for the official schema.

Provider-specific extensions may be retained where necessary.

## 15. Implementation Sequence

The proposed implementation sequence is:

1. Inspect the AWS CUR and Azure billing schemas.
2. Identify the available source fields and their meanings.
3. Apply the documented AWS and Azure field mappings.
4. Normalize dates, currencies, and numeric data types.
5. Apply provider-specific BilledCost and EffectiveCost calculations.
6. Normalize charge categories and pricing categories.
7. Process commitment discount information.
8. Normalize resource, service, region, and quantity fields.
9. Validate the resulting data against FOCUS 1.0 requirements.
10. Record unresolved issues and correct them before analytical use.

## 16. Issues Requiring Further Investigation

The following items must be considered during implementation and validation:

1. **AWS standardized cost fields:** The supplied AWS CUR Parquet schema did not contain the `cost_analytics_*` standardized cost columns. The correct AWS BilledCost and EffectiveCost calculations therefore require an appropriate standardized-cost export or verified provider-specific transformation rules.

2. **AWS FOCUS extensions:** The supplied multi-provider FOCUS dataset does not contain all five AWS-specific extension fields. Their absence must not be interpreted as evidence that AWS does not support them.

3. **Azure PricingCategory discrepancy:** The supplied stable FOCUS dataset classifies used commitment records differently from Microsoft's documented Reservation and SavingsPlan mapping. This requires investigation.

4. **Quantity differences:** ConsumedQuantity and PricingQuantity may differ because of unit conversions and pricing block sizes.

5. **Commitment discount mapping:** Reservation and Savings Plans information must be mapped using the correct identifiers, types, statuses, and cost rules.

6. **Record-level validation:** Aggregate cost agreement does not prove one-to-one record-level mapping. Record-level validation requires matching source and output records using appropriate identifiers and billing periods.

7. **Sample limitations:** The available AWS CUR sample and multi-provider FOCUS dataset have not been established as matching account and billing-period extracts. Their totals should not be treated as a direct reconciliation.

These issues should remain documented until they are resolved through source-data inspection, implementation checks, or additional provider documentation.

## 17. Conclusion

FOCUS normalization requires more than renaming AWS and Azure columns. It requires understanding the meaning of each billing field and applying the correct provider-specific rules.

BilledCost, EffectiveCost, ChargeCategory, PricingCategory, quantities, and commitment discounts must be handled carefully to maintain consistent and meaningful cost information.

The proposed rules provide a common approach for preparing AWS and Azure billing data for FOCUS-based analysis in FinOpsFlow. The unresolved items identified in this review must be addressed during implementation and validation before the normalized output is treated as fully verified.

## 18. References

1. FinOps Foundation – FOCUS Specification 1.0:  
   https://focus.finops.org/docs/specification/v1-0/

2. FOCUS 1.0 – Charge Category:  
   https://focus.finops.org/docs/specification/v1-0/columns/cost-and-usage/charge-category/

3. AWS – FOCUS 1.0 with AWS Columns:  
   https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-focus-1-0-aws-columns.html

4. AWS – CUR 2.0 Cost Analytics Columns:  
   https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-cost-analytics.html

5. AWS – CUR 2.0 Table Dictionary:  
   https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2.html

6. Microsoft Learn – Validate FOCUS Data:  
   https://learn.microsoft.com/en-us/cloud-computing/finops/focus/validate

7. Microsoft Learn – FOCUS Cost and Usage Details Schema:  
   https://learn.microsoft.com/azure/cost-management-billing/dataset-schema/cost-usage-details-focus
