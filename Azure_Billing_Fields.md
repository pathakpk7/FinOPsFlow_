Azure Billing Dataset – Field Understanding

1. Introduction

As part of the FinOpsFlow project, the Azure billing datasets shared by the team were examined to understand their structure and the purpose of their fields.
The supplied datasets include Azure Enterprise Agreement (EA) cost information and pricing information. The cost datasets follow the FOCUS billing data structure, while the pricing dataset contains meter and price-related details.
Understanding these fields is important for identifying cloud expenditure, examining service usage, and supporting cost analysis.

 2. Dataset Files

The following Azure-related files were provided:

| File Name | Description |
| `EA-Cost-FOCUS_1.0.csv` | Azure cost dataset following FOCUS 1.0 structure. |
| `EA-Cost-FOCUS_1.0-preview.csv` | Preview version of the Azure cost dataset using an earlier FOCUS structure. |
| `EA-Prices.csv` | Azure pricing dataset containing meter, product, and pricing information. |

The two cost files contain billing-related information, while the pricing file provides additional information about the prices associated with Azure services and meters.

3. Understanding Azure Cost Dataset Fields

The `EA-Cost-FOCUS_1.0.csv` file contains approximately 96 columns. These fields can be understood by grouping them according to their purpose.

3.1 Billing Account Information

| Field Name | Description |
| `BillingAccountId` | Unique identifier of the billing account. |
| `BillingAccountName` | Name of the billing account. |
| `BillingAccountType` | Type of billing account. |
| `InvoiceIssuerName` | Name of the organization issuing the invoice. |
These fields help identify the billing account and the organization responsible for issuing the invoice.

3.2 Billing Period Information

| Field Name | Description |
| `BillingPeriodStart` | Starting date and time of the billing period. |
| `BillingPeriodEnd` | Ending date and time of the billing period. |
| `ChargePeriodStart` | Starting date and time of the charge period. |
| `ChargePeriodEnd` | Ending date and time of the charge period. |
These fields help organize billing records by time and support periodic cost analysis.

3.3 Cost Information

| Field Name | Description |
| `BilledCost` | Cost amount billed for the record. |
| `EffectiveCost` | Cost allocated to the record after applicable discounts and commitment-related adjustments, as defined by FOCUS. |
| `ContractedCost` | Cost calculated using the contracted pricing arrangement. |
| `ListCost` | Cost calculated using the list price. |
| `BillingCurrency` | Currency in which the billing amounts are recorded. |
These fields help examine billed expenditure and understand differences between billed, effective, contracted, and list costs.

3.4 Charge Information

| Field Name | Description |
| `ChargeCategory` | Broad category of the charge. |
| `ChargeClass` | Classification of the charge, where applicable. |
| `ChargeDescription` | Description explaining the charge. |
| `ChargeFrequency` | Frequency associated with the charge. |
| `ChargeSubcategory` | More specific classification of the charge, where available. |
These fields help understand the nature of charges and distinguish different billing entries.

3.5 Usage and Quantity Information

| Field Name | Description |
| `ConsumedQuantity` | Quantity of a resource or service consumed. |
| `ConsumedUnit` | Unit used to measure the consumed quantity. |
| `PricingQuantity` | Quantity used for pricing calculations. |
| `PricingUnit` | Unit associated with the pricing quantity. |
These fields help understand the amount of cloud resources consumed and how that consumption is considered for pricing.

3.6 Resource and Service Information

| Field Name | Description |
| `ResourceId` | Identifier of the resource associated with the billing record. |
| `ResourceName` | Name of the resource. |
| `ResourceType` | Type of cloud resource. |
| `ServiceName` | Name of the Azure service associated with the record. |
| `ServiceCategory` | Category of the service. |
| `RegionId` | Identifier of the region. |
| `RegionName` | Name of the region. |
| `AvailabilityZone` | Availability zone associated with the resource, where available. |
These fields help identify which resources, services, and regions contribute to cloud expenditure.

3.7 Pricing Information

| Field Name | Description |
| `PricingCategory` | Category describing the pricing arrangement. |
| `ContractedUnitPrice` | Unit price based on the contracted pricing arrangement. |
| `ListUnitPrice` | Standard list price per unit. |
| `SkuId` | Identifier of the stock keeping unit (SKU). |
| `SkuPriceId` | Identifier associated with the SKU price. |
These fields help examine the pricing applied to cloud services and compare contracted prices with list prices.

3.8 Commitment Discount Information

| Field Name | Description |
| `CommitmentDiscountCategory` | Category of the commitment discount. |
| `CommitmentDiscountId` | Identifier of the commitment discount. |
| `CommitmentDiscountName` | Name of the commitment discount. |
| `CommitmentDiscountType` | Type of commitment discount. |
These fields help understand commitment-based discounts represented in the billing records.

3.9 Account and Subscription Information

| Field Name | Description |
| `SubAccountId` | Identifier of the sub-account. |
| `SubAccountName` | Name of the sub-account. |
| `SubAccountType` | Type of sub-account. |
These fields help organize billing information across different sub-accounts.

3.10 Additional Information

| Field Name | Description |
| `ProviderName` | Name of the cloud provider. |
| `PublisherName` | Name of the publisher associated with the service or product. |
| `Tags` | Additional resource labels or metadata used for organization and cost allocation. |
The dataset also contains provider-specific fields beginning with `x_`. These fields provide additional information that may be specific to the source provider or dataset.

4. Understanding the Azure Pricing Dataset

The `EA-Prices.csv` file contains approximately 23 columns. It provides information about Azure meters, products, and their associated prices.
 4.1 Meter Information

| Field Name | Description |
| `MeterID` | Unique identifier of the meter. |
| `MeterName` | Name of the meter. |
| `MeterType` | Type of meter. |
| `MeterCategory` | Category of the meter. |
| `MeterSubCategory` | Subcategory of the meter. |
| `ServiceFamily` | Service family associated with the meter. |
These fields help identify the Azure service usage component being priced.

4.2 Product Information

| Field Name | Description |
| `Product` | Name of the product. |
| `SkuID` | Identifier of the SKU. |
| `ProductID` | Identifier of the product. |
| `PartNumber` | Product or pricing part number. |
| `OfferID` | Identifier of the associated offer. |
These fields help identify the products and offers associated with Azure pricing.

4.3 Price Information

| Field Name | Description |
| `UnitPrice` | Price charged per unit according to the pricing record. |
| `BasePrice` | Base price associated with the product or meter. |
| `MarketPrice` | Market price associated with the product or meter. |
| `CurrencyCode` | Currency in which the price is expressed. |
| `IncludedQuantity` | Quantity included under the pricing arrangement. |
These fields help understand the price structure and compare different price values.

 4.4 Additional Pricing Details

| Field Name | Description |
| `EnrollmentNumber` | Identifier of the enrollment associated with the pricing record. |
| `MeterRegion` | Region associated with the meter. |
| `UnitOfMeasure` | Unit used to measure the priced item. |
| `EffectiveStartDate` | Date from which the price becomes effective. |
| `EffectiveEndDate` | Date until which the price is effective. |
| `Term` | Term associated with the pricing arrangement. |
| `PriceType` | Classification of the price type. |
These fields help determine where and when a particular price applies.

5. Difference Between Azure Cost and Pricing Datasets

The cost and pricing datasets serve different purposes.
| Cost Dataset | Pricing Dataset |
| Contains billing and expenditure information. | Contains product and meter pricing information. |
| Includes billed and effective costs. | Includes unit, base, and market prices. |
| Contains resource and service details. | Contains meter and product details. |
| Supports analysis of recorded cloud expenditure. | Supports understanding of pricing arrangements. |
Both datasets provide useful information for understanding cloud costs. However, their records should only be joined when suitable matching identifiers and compatible pricing periods are available.

6. Difference Between FOCUS 1.0 and Preview Datasets

Two versions of the Azure cost dataset were provided:
- `EA-Cost-FOCUS_1.0.csv`
- `EA-Cost-FOCUS_1.0-preview.csv`
The FOCUS 1.0 file contains approximately 96 columns, while the preview file contains approximately 94 columns.
Some fields differ between the two versions. For example:
| FOCUS 1.0 | Preview Version |
| `RegionId` | `Region` |
| `RegionName` | `Region` |
| `ConsumedQuantity` | `UsageQuantity` |
| `ConsumedUnit` | `UsageUnit` |
| `ChargeClass` | Not present in the inspected preview structure |
| `CommitmentDiscountStatus` | Not present in the inspected preview structure |
The preview dataset also contains fields such as `ChargeSubcategory`.
These differences show why the dataset version must be considered before performing analysis or combining records.

7. Importance of Azure Billing Fields in FinOpsFlow

The Azure billing fields support the following project activities:
1. Cost Monitoring: `BilledCost` helps examine recorded cloud expenditure.
2. Service-wise Analysis: `ServiceName` and `ServiceCategory` help identify services contributing to costs.
3. Resource-wise Analysis: `ResourceId` and `ResourceName` help associate costs with individual resources.
4. Time-based Analysis: Billing and charge period fields support analysis over different periods.
5. Usage Analysis: `ConsumedQuantity` and `ConsumedUnit` provide information about resource consumption.
6. Pricing Analysis: Pricing fields help understand the relationship between usage and cost.
7. Discount Analysis: Commitment discount fields help examine discounts applied to billing records.
8. Regional Analysis: Region-related fields help examine expenditure across Azure regions.

8. Initial Observations

Based on the supplied dataset structures, the following observations were made:
- Two Azure cost datasets were provided: a FOCUS 1.0 version and a preview version.
- The FOCUS 1.0 cost dataset contains approximately 96 columns.
- The preview cost dataset contains approximately 94 columns.
- The cost datasets contain billing, charge, resource, service, usage, and pricing-related information.
- The Azure pricing dataset contains approximately 23 columns.
- The pricing dataset provides meter, product, region, and price information.
- Some field names and available columns differ between the FOCUS 1.0 and preview versions.

9. Limitations and Points to Verify

Before detailed analysis, the following points should be checked:
- Verify the actual values and currency in the billing records.
- Check for missing values and duplicate records.
- Confirm which FOCUS version will be used for the main project analysis.
- Verify whether the pricing records can be matched with billing records using suitable identifiers such as meter or SKU information.
- Check the effective dates and units before comparing prices.
- Do not assume that every field is populated in every billing record.
- Do not directly combine the preview and FOCUS 1.0 datasets without checking their schema differences.

10. Conclusion

The examination of the Azure datasets provided an understanding of the available billing and pricing information.
The cost datasets contain details about billing accounts, charges, resources, services, usage, and expenditure. The pricing dataset provides additional information about meters, products, and their associated prices.
Understanding these fields is an important step in FinOpsFlow because it supports further investigation of cloud expenditure and prepares the project for multi-cloud cost analysis.
