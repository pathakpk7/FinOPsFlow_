# Azure Billing to FOCUS 1.0 Field Mapping

## 1. Introduction

The FinOpsFlow project uses Microsoft Azure billing datasets to understand how Azure cost and usage information can be represented using the FinOps Open Cost and Usage Specification (FOCUS) 1.0 format.

Azure provides billing information through different datasets, including Actual Cost, Amortized Cost and FOCUS-formatted exports. These datasets contain related information but represent costs differently.

The purpose of this document is to:

- Identify the important fields in Azure Actual and Amortized billing datasets.
- Map Azure billing fields to their corresponding FOCUS 1.0 fields.
- Understand how cost, usage, pricing and commitment information is represented.
- Compare the stable FOCUS 1.0 and FOCUS 1.0 Preview datasets.
- Record validation results and limitations observed in the supplied datasets.

The mappings are based on the supplied CSV files and Microsoft's official FOCUS documentation.

## 2. Datasets Used

The following four datasets were inspected.

| Dataset | Records | Columns | Purpose |
|---|---:|---:|---|
| EA-Cost-Actual.csv | 135,253 | 55 | Contains actual billed costs and usage information. |
| EA-Cost-Amortized.csv | 135,271 | 55 | Contains costs after allocating eligible commitment charges across their usage periods. |
| EA-Cost-FOCUS_1.0.csv | 135,272 | 96 | Contains the stable FOCUS 1.0 representation. |
| EA-Cost-FOCUS_1.0-preview.csv | 135,272 | 94 | Contains the earlier FOCUS 1.0 Preview representation. |

All four files contain Enterprise Agreement (EA) sample billing data.

The files are used together because FOCUS combines actual and amortized cost information into a unified dataset.

## 3. Understanding the Azure Billing Datasets

### 3.1 Actual Cost Dataset

The Actual Cost dataset represents charges associated with Azure usage and purchases.

Important fields include:

- `CostInBillingCurrency` – Actual cost in the billing currency.
- `BillingCurrencyCode` – Currency used for billing.
- `ChargeType` – Type of charge, such as Usage or Purchase.
- `Quantity` – Amount of usage.
- `UnitPrice` – Agreed unit price.
- `PayGPrice` – Pay-as-you-go price.
- `PricingModel` – Pricing model, such as OnDemand, Reservation, SavingsPlan or Spot.
- `ResourceId` – Identifier of the Azure resource.
- `SubscriptionId` – Identifier of the subscription.

The supplied Actual dataset contains 135,253 records.

Observed charge types:

| ChargeType | Records |
|---|---:|
| Usage | 135,252 |
| Purchase | 1 |

### 3.2 Amortized Cost Dataset

The Amortized Cost dataset represents costs after eligible commitment purchases, such as reservations and savings plans, are distributed across the periods in which their benefits are used.

Important fields include:

- `CostInBillingCurrency` – Amortized cost in the billing currency.
- `EffectivePrice` – Effective price after applicable discounts and amortization.
- `ReservationId` – Reservation identifier, where available.
- `ReservationName` – Reservation name, where available.
- `PricingModel` – Pricing model used for the charge.
- `ChargeType` – Type of charge.
- `benefitId` – Identifier of the applicable commitment benefit.
- `benefitName` – Name of the applicable commitment benefit.

The supplied Amortized dataset contains 135,271 records.

Observed charge types:

| ChargeType | Records |
|---|---:|
| Usage | 135,252 |
| UnusedSavingsPlan | 19 |

Actual and amortized datasets should not be treated as identical files or interchangeable cost measurements.

### 3.3 FOCUS 1.0 Dataset

The stable FOCUS dataset combines actual and amortized cost information into one standardized structure.

It contains fields for:

- Billing account information.
- Charge classification.
- Actual and effective costs.
- Pricing and quantities.
- Commitment discounts.
- Resource and service information.
- Subscription details.
- Tags and additional Azure-specific fields.

The supplied stable dataset contains 135,272 records and 96 columns.

## 4. Azure-to-FOCUS Field Mapping

The following tables summarize the important mappings documented by Microsoft.

### 4.1 Billing and Account Fields

| Azure Actual/Amortized Field | FOCUS 1.0 Field | Mapping Type |
|---|---|---|
| `BillingAccountId` | `BillingAccountId` | Direct |
| `BillingAccountName` | `BillingAccountName` | Direct |
| `BillingCurrencyCode` | `BillingCurrency` | Direct |
| `BillingPeriodStartDate` | `BillingPeriodStart` | Direct |
| `BillingPeriodEndDate` | `BillingPeriodEnd` | Derived |
| `BillingProfileId` | `x_BillingProfileId` | Direct |
| `BillingProfileName` | `x_BillingProfileName` | Direct |
| `InvoiceSectionId` | `x_InvoiceSectionId` | Direct, when populated |
| `InvoiceSectionName` | `x_InvoiceSectionName` | Direct |
| `AccountName` | `x_AccountName` | Direct |
| `AccountOwnerId` | `x_AccountOwnerId` | Direct |

**Important notes:**

- FOCUS uses an exclusive billing-period end date. The Azure `BillingPeriodEndDate` is converted by adding one day.
- For Enterprise Agreement accounts, `BillingAccountId` and `BillingAccountName` are used directly.
- `BillingProfileId` and `BillingProfileName` are represented through their corresponding FOCUS extension fields.
- The supplied native datasets have empty `InvoiceSectionId` values, although the stable FOCUS export contains populated `x_InvoiceSectionId` values.

### 4.2 Cost Fields

| Azure Field | FOCUS 1.0 Field | Mapping Type |
|---|---|---|
| Actual `CostInBillingCurrency` | `BilledCost` | Direct |
| Amortized `CostInBillingCurrency` | `EffectiveCost` | Direct |
| `CostInBillingCurrency` | `x_BilledCostInUsd` / `x_EffectiveCostInUsd` | Conditional |
| `EffectivePrice` | `x_EffectiveUnitPrice` | Direct |
| `PayGPrice` | `ListUnitPrice` | Direct for EA |
| `PayGPrice × Quantity` | `ListCost` | Calculated for EA |
| `UnitPrice` | `ContractedUnitPrice` | Block-size adjusted |
| `UnitPrice × Quantity` | `ContractedCost` | Calculated for EA |

**Important notes:**

- `BilledCost` represents the actual invoiced cost and must be compared with the Actual Cost dataset.
- `EffectiveCost` represents amortized cost and must be compared with the Amortized Cost dataset.
- `BilledCost` and `EffectiveCost` are different cost measurements.
- `PricingQuantity` and `ContractedUnitPrice` must account for pricing block size where applicable.
- `x_PricingBlockSize` and `x_PricingUnitDescription` provide additional information for interpreting pricing calculations.
- The supplied EA datasets use USD as their billing currency.

### 4.3 Charge and Frequency Fields

| Azure Field | FOCUS 1.0 Field | Mapping Type |
|---|---|---|
| `ChargeType` | `ChargeCategory` | Conditional |
| `ChargeType = Refund` | `ChargeClass = Correction` | Conditional |
| `ChargeType = RoundingAdjustment` | `ChargeCategory = Adjustment` | Conditional |
| `Frequency` | `ChargeFrequency` | Value conversion |
| `Date` | `ChargePeriodStart` | Direct |

Charge mapping rules:

| Azure ChargeType | FOCUS Representation |
|---|---|
| Usage | `ChargeCategory = Usage` |
| Purchase | `ChargeCategory = Purchase` |
| Refund | `ChargeClass = Correction` |
| RoundingAdjustment | `ChargeCategory = Adjustment` |
| UnusedReservation | `ChargeCategory = Usage`, with unused commitment details |
| UnusedSavingsPlan | `ChargeCategory = Usage`, with unused commitment details |

Frequency mapping:

| Azure Frequency | FOCUS ChargeFrequency |
|---|---|
| OneTime | One-Time |
| Recurring | Recurring |
| UsageBased | Usage-Based |

The supplied datasets contain Usage, Purchase and UnusedSavingsPlan records. They do not contain Refund or RoundingAdjustment records.

### 4.4 Pricing and Quantity Fields

| Azure Field | FOCUS 1.0 Field | Mapping Type |
|---|---|---|
| `PricingModel = OnDemand` | `PricingCategory = Standard` | Value conversion |
| `PricingModel = Spot` | `PricingCategory = Dynamic` | Value conversion |
| `PricingModel = Reservation` | `PricingCategory = Committed` | Value conversion |
| `PricingModel = SavingsPlan` | `PricingCategory = Committed` | Value conversion |
| `Quantity` | `ConsumedQuantity` | Conditional |
| `Quantity` | `PricingQuantity` | Block-size adjusted |
| `UnitOfMeasure` | `PricingUnit` | Parsed |
| `UnitOfMeasure` | `x_PricingUnitDescription` | Supporting field |

The quantity fields have different meanings:

- `ConsumedQuantity` represents the amount of actual usage.
- `PricingQuantity` represents the quantity used for pricing calculations.
- `PricingQuantity` can differ from `ConsumedQuantity` when pricing block sizes apply.

The commitment-related fields must also be considered when identifying reservation and savings plan usage.

### 4.5 Commitment Discount Fields

| Azure Field | FOCUS 1.0 Field | Mapping Type |
|---|---|---|
| `benefitId` | `CommitmentDiscountId` | Direct |
| `benefitName` | `CommitmentDiscountName` | Direct |
| `PricingModel = Reservation` | `CommitmentDiscountType = Reservation` | Value conversion |
| `PricingModel = SavingsPlan` | `CommitmentDiscountType = Savings Plan` | Value conversion |
| Reservation commitment | `CommitmentDiscountCategory = Usage` | Value conversion |
| Savings plan commitment | `CommitmentDiscountCategory = Spend` | Value conversion |
| `ChargeType = UnusedReservation` | `CommitmentDiscountStatus = Unused` | Conditional |
| `ChargeType = UnusedSavingsPlan` | `CommitmentDiscountStatus = Unused` | Conditional |

Important considerations:

- `BenefitId` is preferred over `ReservationId` because it can identify both reservation and savings plan benefits.
- `BenefitName` is preferred over `ReservationName` for the same reason.
- `CommitmentDiscountType` distinguishes reservations from savings plans.
- `CommitmentDiscountCategory` distinguishes usage-based and spend-based commitments.
- `CommitmentDiscountStatus` distinguishes used and unused commitment amounts.

### 4.6 Resource and Service Fields

| Azure Field | FOCUS 1.0 Field | Mapping Type |
|---|---|---|
| `ResourceId` | `ResourceId` | Direct |
| `ResourceName` | `ResourceName` | Direct |
| `ResourceGroup` | `x_ResourceGroupName` | Direct |
| `ResourceLocation` | `RegionName` / `RegionId` | Normalized |
| `MeterRegion` | `x_SkuRegion` | Direct |
| `MeterCategory` | `ServiceName` | Grouping |
| `MeterCategory` | `x_SkuMeterCategory` | Direct |
| `MeterSubCategory` | `x_SkuMeterSubcategory` | Direct |
| `MeterId` | `x_SkuMeterId` | Direct |
| `MeterName` | `x_SkuMeterName` | Direct |
| `ServiceFamily` | `x_SkuServiceFamily` | Direct, when populated |

Important notes:

- `ServiceName` represents the service offering.
- `ServiceCategory` represents the broader classification of the service.
- `ResourceLocation` is represented through normalized region information.
- `MeterRegion` describes the SKU's region and can differ from the resource region.
- In FOCUS 1.0, the meter name is represented by the Azure extension `x_SkuMeterName`.

### 4.7 Additional Azure-Specific Fields

| Azure Field | FOCUS 1.0 Field |
|---|---|
| `AdditionalInfo` | `x_SkuDetails` |
| `Tags` | `Tags` |
| `CostCenter` | `x_CostCenter` |
| `CostAllocationRuleName` | `x_CostAllocationRuleName` |
| `OfferId` | `x_SkuOfferId` |
| `PartNumber` | `x_SkuPartNumber` |
| `ProductOrderId` | `x_SkuOrderId` |
| `ProductOrderName` | `x_SkuOrderName` |
| `Term` | `x_SkuTerm` |
| `IsAzureCreditEligible` | `x_SkuIsCreditEligible` |
| `PublisherName` | `PublisherName` |

Additional considerations:

- Tags should be represented as a JSON object.
- `x_PublisherCategory` identifies whether the charge is associated with the cloud provider or a third-party marketplace.
- The supplied dataset contains `PublisherType = Azure` and `x_PublisherCategory = Cloud Provider`.
- Some FOCUS fields are supplied or enriched by Microsoft billing metadata rather than being direct copies of native billing columns.

## 5. Stable FOCUS 1.0 and Preview Comparison

The supplied stable and preview datasets contain different field structures and value representations.

| Feature | FOCUS 1.0 Preview | Stable FOCUS 1.0 |
|---|---|---|
| Number of columns | 94 | 96 |
| Region | `Region` | `RegionId`, `RegionName` |
| Usage quantity | `UsageQuantity` | `ConsumedQuantity` |
| Usage unit | `UsageUnit` | `ConsumedUnit` |
| Commitment usage classification | `ChargeSubcategory` | `CommitmentDiscountStatus` |
| Charge correction classification | Not included | `ChargeClass` |
| Pricing category | On-Demand, Dynamic, Commitment-Based | Standard, Dynamic, Committed |
| Availability zone | Present but empty | Not included |

Other differences:

- Preview contains `x_OnDemandCost`, `x_OnDemandUnitPrice` and `x_ChargeId`, which are not present in the supplied stable dataset.
- Stable FOCUS includes `ContractedCost`, `ContractedUnitPrice`, `ConsumedQuantity` and `ConsumedUnit`.
- Both versions contain `BilledCost`, `EffectiveCost`, `ChargeCategory` and commitment-related information.

The stable dataset should be used as the primary FOCUS 1.0 reference for this project. The preview dataset is retained for understanding earlier schema differences.

## 6. Dataset Validation and Observations

The four supplied files were inspected using their actual headers, records and numeric cost values.

### 6.1 Record Count Validation

| Dataset | Records |
|---|---:|
| Actual Cost | 135,253 |
| Amortized Cost | 135,271 |
| Stable FOCUS 1.0 | 135,272 |
| FOCUS 1.0 Preview | 135,272 |

FOCUS contains more records than either individual source dataset because it combines actual and amortized cost information. It does not simply concatenate both source files, as many records overlap.

### 6.2 Cost Total Validation

The following aggregate totals were calculated from the supplied CSV files.

| Comparison | Total Cost (USD) |
|---|---:|
| Actual `CostInBillingCurrency` | 35,445.859030004574 |
| Stable FOCUS `BilledCost` | 35,445.859030004574 |
| Preview FOCUS `BilledCost` | 35,445.859030004574 |
| Amortized `CostInBillingCurrency` | 36,040.596124704831 |
| Stable FOCUS `EffectiveCost` | 36,040.596124704831 |
| Preview FOCUS `EffectiveCost` | 36,040.596124704831 |

**Observation:** The aggregate Actual Cost total matches the aggregate FOCUS `BilledCost` total. Similarly, the aggregate Amortized Cost total matches the aggregate FOCUS `EffectiveCost` total.

This confirms aggregate cost consistency for the supplied datasets. It does not independently prove that every individual field or record has been mapped correctly.

### 6.3 Commitment Discount Observations

The stable FOCUS dataset contains the following commitment-related values:

| Field | Observed Values |
|---|---|
| `CommitmentDiscountCategory` | Usage, Spend |
| `CommitmentDiscountStatus` | Used, Unused |
| `CommitmentDiscountType` | Reservation, Savings Plan |

Record counts:

| Commitment Field | Value | Records |
|---|---|---:|
| CommitmentDiscountType | Reservation | 618 |
| CommitmentDiscountType | Savings Plan | 85 |
| CommitmentDiscountStatus | Used | 683 |
| CommitmentDiscountStatus | Unused | 19 |
| CommitmentDiscountCategory | Usage | 618 |
| CommitmentDiscountCategory | Spend | 85 |

These values demonstrate that the stable FOCUS dataset contains reservation and savings plan commitment information.

### 6.4 Pricing Category Validation Finding

Microsoft's documented mapping rules associate:

- OnDemand with Standard.
- Spot with Dynamic.
- Reservation and SavingsPlan with Committed.

However, the supplied stable FOCUS dataset does not consistently reflect that relationship.

In the supplied stable dataset:

- `PricingCategory = Standard` appears on 135,253 records.
- `PricingCategory = Committed` appears on 19 records.
- 683 records have `CommitmentDiscountStatus = Used`, but their `PricingCategory` is Standard.
- The preview dataset represents 702 commitment-related records using `PricingCategory = Commitment-Based`.

This difference between the documented conversion guidance and the supplied stable output must be treated as a validation finding. The sample should not be used to claim that all commitment-related pricing categories have been successfully reconciled.

### 6.5 Empty and Partially Populated Fields

Some columns are empty in the supplied datasets.

In the native Actual and Amortized datasets, the following fields are completely empty:

- `ServiceInfo1`
- `AvailabilityZone`
- `InvoiceSectionId`

In the stable FOCUS dataset, the following columns are completely empty:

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

Other columns are partially populated:

- `CommitmentDiscountId`, `CommitmentDiscountName` and `CommitmentDiscountType` are empty for most records because not all charges involve commitments.
- `x_SkuDetails` is empty for approximately 56.87% of records.
- `x_SkuRegion` is empty for approximately 58.52% of records.
- `x_CostAllocationRuleName` is empty for approximately 39.13% of records.
- `Tags` is empty for approximately 1.45% of records.

An empty field in this sample does not necessarily mean that the field is unsupported by Azure or by FOCUS. It means that the field has no value in the inspected records.

### 6.6 Additional Mapping Observations

- The native datasets contain `ServiceFamily` values, but `x_SkuServiceFamily` is empty throughout the supplied stable FOCUS dataset.
- The native datasets contain an `InvoiceSectionId` column, but it is empty. The stable FOCUS output contains populated `x_InvoiceSectionId` values.
- The stable FOCUS output contains `SkuId` and `SkuPriceId`, although the native EA source files do not contain a corresponding `ProductId` field.
- The supplied files contain no Refund or RoundingAdjustment records, so those mappings could not be validated against actual examples.

These observations should be retained as data-quality and mapping-validation findings rather than treated as proof of incorrect source data.

## 7. Limitations

1. The supplied datasets represent an Enterprise Agreement sample and do not cover every Azure billing agreement type.
2. The datasets contain sample billing records rather than a complete production billing environment.
3. Some native and FOCUS columns are empty or partially populated.
4. Refund and rounding adjustment mappings could not be tested because corresponding records are absent.
5. The stable FOCUS commitment-related pricing category discrepancy requires further investigation.
6. Aggregate cost agreement does not guarantee complete record-level mapping accuracy.
7. Fields that are generated or enriched by Microsoft's export process should not be assumed to have a direct native source-column equivalent.

The supplied sample data should be used for development and mapping validation, not treated as a production billing dataset.

## 8. Conclusion

The Azure Actual and Amortized billing datasets provide the source information needed to understand Azure costs, usage, pricing and commitment discounts.

FOCUS 1.0 combines this information into a standardized structure containing billing, cost, resource, service, pricing and commitment fields.

The inspection of the supplied datasets confirmed that the aggregate Actual Cost total matches FOCUS `BilledCost`, and the aggregate Amortized Cost total matches FOCUS `EffectiveCost`.

The comparison also identified differences between the stable and preview schemas, empty fields and a commitment-related pricing category discrepancy that must be considered during normalization.

This mapping provides the documented Azure field relationships and validation observations needed for the FinOpsFlow normalization process.

## 9. References

1. Microsoft Learn – [FOCUS Cost and Usage Details File Schema](https://learn.microsoft.com/en-us/azure/cost-management-billing/dataset-schema/cost-usage-details-focus)
2. Microsoft Learn – [Validate FOCUS Data](https://learn.microsoft.com/en-us/cloud-computing/finops/focus/validate)
3. Microsoft Learn – [Update Reports to Use FOCUS Columns](https://learn.microsoft.com/en-us/cloud-computing/finops/focus/mapping)
4. Microsoft Learn – [FinOps Toolkit Open Data](https://learn.microsoft.com/en-us/cloud-computing/finops/toolkit/open-data)
