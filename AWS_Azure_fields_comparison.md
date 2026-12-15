# AWS and Azure Field Comparison

## 1. Introduction

The FinOpsFlow project uses billing data from different cloud providers, including Amazon Web Services (AWS) and Microsoft Azure.
Each cloud provider provides billing information using its own data structure and field names. The purpose of this comparison is to understand the available billing fields and identify how they can be standardized using the FinOps Open Cost and Usage Specification (FOCUS) 1.0.

## 2. Dataset Inventory

The following datasets are available for the project:

| Dataset | Description |
|---|---|
| EA-Cost-Actual.csv | Azure actual cost and usage billing data. |
| EA-Cost-Amortized.csv | Azure amortized cost and usage billing data. |
| EA-Cost-FOCUS-1.0.csv | Azure billing data in FOCUS 1.0 format. |
| EA-Cost-FOCUS-1.0-preview.csv | Azure billing data in a preview version of the FOCUS format. |
| EA-Prices.csv | Azure pricing and meter information. |
| focus_data_table.csv.gz | Compressed AWS billing dataset in FOCUS-style format. AWS provider identity was confirmed in the first five examined records. |
| focus_data_table.sql.gz | Compressed SQL definition of the FOCUS data table. |

## 3. Initial Analysis of Azure Billing Datasets

### 3.1 Actual Cost Dataset

File: `EA-Cost-Actual.csv`
Initial observations:
- The dataset contains columns up to Excel column BC.
- Several columns contain missing values.
- The following columns were observed to be completely empty:
  - Product
  - Product Order ID
  - Product Order Name
  - Team
  - Benefit ID
  - Benefit Name
- Other columns contain a mixture of available and missing values.

### 3.2 Amortized Cost Dataset

File: `EA-Cost-Amortized.csv`
Initial observations:
- The dataset has the same observed column structure as the Actual Cost dataset.
- The same completely empty columns were observed.
- Other columns contain a mixture of available and missing values.

### 3.3 Identified Billing and Pricing Fields

The following fields were identified during the initial inspection:

| Field | Category | Initial understanding |
|---|---|---|
| CostInBillingCurrency | Cost | Cost amount expressed in the billing currency. |
| CostCenter | Organizational information | Identifies the associated cost center, when available. |
| EffectivePrice | Pricing | Effective price per unit. |
| UnitPrice | Pricing | Price per unit. |
| PricingModel | Pricing | Indicates the pricing model used. |

### 3.4 Actual Cost vs. Amortized Cost

Both datasets have the same observed column structure, but their `CostInBillingCurrency` values are different.
The two datasets therefore represent different cost calculations and should not be treated as duplicate or cleaned versions of one another.
- Actual Cost data represents charges recorded in the billing period.
- Amortized Cost data distributes applicable commitment-related costs across the periods in which the benefits are used.

### 3.5 Initial Data Quality Observations

- Some columns contain missing values.
- Six identified columns were completely empty in the inspected datasets.
- The Actual and Amortized datasets have different cost values despite having the same observed column structure.
- Further validation is required to understand missing fields and compare the datasets completely.

### 3.6 Azure FOCUS 1.0 Dataset

File: `EA-Cost-FOCUS-1.0.csv`
Initial observations:
- The dataset contains columns from A to CR in Excel.
- Several fields contain populated billing information, while some fields are completely empty.
- The following fields were observed to contain no values:

| Field Name | Description |
|---|---|
| ChargeClass | Charge classification information |
| CommitmentDiscountId | Commitment discount identifier |
| CommitmentDiscountName | Commitment discount name |
| CommitmentDiscountStatus | Commitment discount status |
| CommitmentDiscountType | Commitment discount type |
| X_CustomerName | Customer name |
| X_CustomerId | Customer identifier |
| X_EffectiveCostInUSD | Effective cost expressed in USD |
| X_InvoiceId | Invoice identifier |
| X_InvoiceIssuerId | Invoice issuer identifier |
| X_ListCostInUSD | List cost expressed in USD |
| X_PartnerCreditType | Partner credit type |
| X_CreditRate | Credit rate |
| X_ResellerId | Reseller identifier |
| X_ResellerName | Reseller name |
| X_SKUOrderName | SKU order name |
| X_SKUServiceFamily | SKU service family |
| X_SKUTerm | SKU term |
| X_SKUType | SKU type |

These observations indicate that certain optional billing, commitment discount, customer, invoice, reseller and SKU-related fields are not populated in this particular export.
The absence of values in these fields does not indicate that the FOCUS 1.0 specification does not support them. Further comparison with the source billing data is required to determine whether equivalent information is available.

### 3.7 Populated Fields and Sample Record Analysis

The Azure FOCUS 1.0 dataset contains several populated fields that provide information about cloud provider, billing costs, currency and services.
The following fields were examined using sample records:

| Field Name | Observed Values | Description |
|---|---|---|
| ProviderName | Microsoft | Identifies the cloud service provider. |
| BilledCost | 0.0000576, 0.0000000111, 0, 0.560541, -0.0000015 | Represents the billed cost associated with a record. |
| EffectiveCost | 0.0000576, 0.0000000111, 0, 0.560541, -0.0000015 | Represents the effective cost associated with a record. |
| BillingCurrency | USD | Specifies the currency used for billing. |
| ServiceName | Azure DNS, Azure Machine Learning, Storage Accounts, Virtual Network | Identifies the Azure service associated with a billing record. |

**Observations:**

1. The inspected records identify Microsoft as the cloud provider.
2. The billing currency in the inspected records is USD.
3. The dataset contains multiple Azure services, including Azure DNS, Azure Machine Learning, Storage Accounts and Virtual Network.
4. The first five inspected BilledCost and EffectiveCost values are identical.
5. The BilledCost field contains positive, zero and negative values.

These observations are based on sample records and do not establish that the two cost fields are identical throughout the complete dataset.

### 3.8 Azure FOCUS 1.0 Preview Dataset

File: `EA-Cost-FOCUS-1.0-preview.csv`
The Azure FOCUS 1.0 Preview dataset contains billing, cost, pricing, resource, service, usage and additional provider-specific information.
The following groups of fields were identified during schema inspection:

| Category | Identified Fields |
|---|---|
| Billing Information | BillingAccountId, BillingAccountName, BillingAccountType, BillingCurrency, BillingPeriodStart, BillingPeriodEnd |
| Cost Information | BilledCost, ListCost, OnDemandCost |
| Charge Information | ChargeCategory, ChargeDescription, ChargeFrequency, ChargeSubcategory, ChargePeriodStart, ChargePeriodEnd |
| Commitment Information | CommitmentDiscountCategory, CommitmentDiscountId, CommitmentDiscountName, CommitmentDiscountType, CommitmentDiscountEffectiveCost |
| Pricing Information | PricingCategory, PricingQuantity, PricingUnit, ListUnitPrice |
| Resource Information | ResourceId, ResourceName, ResourceType, AvailabilityZone |
| Service Information | ServiceCategory, ServiceName |
| Usage Information | UsageQuantity, UsageUnit |
| Provider Information | ProviderName, PublisherName |
| Additional Provider-Specific Information | X_CostCenter, X_BillingExchangeRate, X_ResourceGroupName, X_InvoiceId, X_CustomerId and other X-prefixed fields |

#### Completely Empty Fields

The following 20 fields were identified as having no populated values in the inspected dataset:

1. AvailabilityZone
2. CommitmentDiscountCategory
3. CommitmentDiscountId
4. CommitmentDiscountName
5. CommitmentDiscountType
6. X_CustomerId
7. X_CustomerName
8. X_EffectiveCostInUSD
9. X_InvoiceId
10. X_InvoiceIssuerId
11. X_OnDemandCostInUSD
12. X_PartnerCreditApplied
13. X_PartnerCreditRate
14. X_ResellerId
15. X_ResellerName
16. X_SKUOrderName
17. X_SKUServiceFamily
18. X_SKUTerm
19. X_SKUTier
20. X_SKUOrderId

#### Comparison with the Stable FOCUS 1.0 Dataset

The Preview and stable FOCUS 1.0 datasets contain several common billing fields, including BilledCost, BillingAccountId, BillingCurrency, ChargeCategory, ChargePeriodStart, ChargePeriodEnd, ProviderName, ResourceId and ServiceName.
However, differences were observed in their reported field names and available fields.
Examples include:
| Stable FOCUS 1.0 Dataset | Preview Dataset |
|---|---|
| RegionId | Region |
| RegionName | Region |
| ChargeClass | Not listed in the inspected Preview schema |
| ChargeSubcategory | Present |
| CommitmentDiscountStatus | Not listed in the inspected Preview schema |
| CommitmentDiscountEffectiveCost | Present |
| UsageQuantity | Present |
| UsageUnit | Present |
| OnDemandCost | Present |

These differences show why the stable and preview datasets should be inspected separately rather than assuming that their schemas are identical.
The empty fields identified in the Preview dataset indicate that those fields are available in its schema but are not populated in the inspected export.
**Note:** The observations in this section are based on the reported schema and empty-field inspection. A complete field-by-field comparison and validation of the two datasets has not yet been performed.

## 4. AWS Billing Dataset Analysis

### 4.1 AWS Dataset Overview

The AWS billing dataset available for this analysis is `focus_data_table.csv.gz`. It is a compressed CSV file containing AWS billing records represented using FOCUS-style fields.
The compressed file size is approximately 473 MB. Its contents were accessed using Python's GZIP and CSV libraries because opening the extracted file directly in Excel resulted in a blank worksheet.
The dataset contains billing, account, resource, service, pricing, and usage-related information.
**Important:** This dataset is already represented in a FOCUS-style structure. It is used here to understand AWS billing fields and their standardized representation. It is not treated as the original raw AWS CUR 2.0 export.

### 4.2 Identified AWS Billing Fields

The following important fields were identified from the dataset header:

| Field | Description |
|---|---|
| ProviderName | Identifies the cloud service provider. |
| BillingAccountId | Identifies the billing account. |
| BillingAccountName | Provides the billing account name. |
| BillingCurrency | Specifies the currency used for billing. |
| BilledCost | Represents the billed cost of a record. |
| EffectiveCost | Represents the effective cost associated with a record. |
| ContractedCost | Represents the cost based on contracted pricing. |
| ChargeCategory | Classifies the type of billing charge. |
| ChargeDescription | Provides details about the billing charge. |
| ChargePeriodStart | Indicates the beginning of the charge period. |
| ChargePeriodEnd | Indicates the end of the charge period. |
| ServiceName | Identifies the cloud service associated with the charge. |
| ResourceId | Identifies the billed resource. |
| ResourceName | Provides the resource name. |
| ResourceType | Specifies the type of resource. |
| RegionId | Identifies the cloud region. |
| RegionName | Provides the region name. |
| PricingCategory | Classifies the pricing arrangement. |
| PricingQuantity | Represents the quantity used for pricing. |
| PricingUnit | Specifies the pricing measurement unit. |
| ConsumedQuantity | Represents the consumed quantity. |
| ConsumedUnit | Specifies the consumption measurement unit. |
| Tags | Contains resource tags used for classification and organization. |

### 4.3 AWS Sample Record Analysis

The first five records were examined to understand the structure and values of the AWS billing dataset.

| Attribute | Observed information |
|---|---|
| ProviderName | AWS in all five examined records |
| BillingCurrency | USD in all five examined records |
| ServiceName | Amazon Virtual Private Cloud, Amazon Elastic Compute Cloud, and AmazonCloudWatch |
| BilledCost | Different numerical values, including zero |
| ResourceId | Resource identifiers are available in the examined records |

The sample confirms that the dataset contains AWS service-level billing information and resource identifiers.
The observations above are based on the first five records and do not represent a complete statistical analysis of the dataset.

### 4.4 AWS Services Identified

The examined records contain the following AWS services:
- Amazon Virtual Private Cloud (VPC)
- Amazon Elastic Compute Cloud (EC2)
- Amazon CloudWatch
These services demonstrate that billing information can be associated with different AWS services and their respective resources.

### 4.5 AWS Dataset Representation

The dataset provides a common structure for representing AWS billing information through standardized fields such as ProviderName, BilledCost, EffectiveCost, BillingCurrency, ServiceName, ResourceId, and charge-period fields.
This structure helps in comparing AWS billing information with Azure billing information using common FOCUS concepts.

## 5. AWS and Azure Field Comparison

### 5.1 Common Billing Fields

AWS and Azure provide billing information using different provider-specific datasets and field structures. However, several billing concepts are common to both providers.
The following fields are important for representing billing information in a standardized format.

| Common FOCUS Field | AWS Dataset | Azure Dataset | Purpose |
|---|---|---|---|
| ProviderName | ProviderName | ProviderName | Identifies the cloud provider. |
| BillingAccountId | BillingAccountId | BillingAccountId | Identifies the billing account. |
| BillingCurrency | BillingCurrency | BillingCurrency | Specifies the billing currency. |
| BilledCost | BilledCost | BilledCost | Represents billed cost. |
| EffectiveCost | EffectiveCost | EffectiveCost | Represents effective cost. |
| ChargePeriodStart | ChargePeriodStart | ChargePeriodStart | Identifies the beginning of the charge period. |
| ChargePeriodEnd | ChargePeriodEnd | ChargePeriodEnd | Identifies the end of the charge period. |
| ServiceName | ServiceName | ServiceName | Identifies the cloud service. |
| ResourceId | ResourceId | ResourceId | Identifies the billed resource. |
| ResourceName | ResourceName | ResourceName | Provides the resource name. |
| ResourceType | ResourceType | ResourceType | Identifies the resource type. |
| RegionId | RegionId | RegionId | Identifies the cloud region. |
| RegionName | RegionName | RegionName | Provides the region name. |
| PricingCategory | PricingCategory | PricingCategory | Classifies the pricing arrangement. |
| PricingQuantity | PricingQuantity | PricingQuantity | Represents the quantity used for pricing. |
| PricingUnit | PricingUnit | PricingUnit | Specifies the pricing measurement unit. |
| Tags | Tags | Tags | Supports resource classification and organization. |
**Note:** The table compares common FOCUS field names and concepts in the inspected AWS header and Azure FOCUS schema. The presence of a field does not guarantee that every corresponding record contains a populated value.

### 5.2 Provider-Specific Field Differences

Although AWS and Azure support common billing concepts, their original billing exports may contain provider-specific fields and naming conventions.
The Azure FOCUS dataset includes additional fields such as:
- X_AccountId
- X_CostCenter
- X_InvoiceSectionId
- X_ResourceGroupName
- X_SKUDescription

The inspected AWS FOCUS-style dataset contains fields such as AvailabilityZone, ConsumedQuantity, ConsumedUnit, and SkuId.
These fields provide additional billing, resource, usage, or provider-related information.
Provider-specific information should be retained where necessary because it can support detailed billing analysis, resource identification, and reporting.

### 5.3 Differences in Service Representation

AWS and Azure use different names for their cloud services.
Examples include:
| AWS Service | Azure Service |
|---|---|
| Amazon Elastic Compute Cloud (EC2) | Virtual Machines |
| Amazon Virtual Private Cloud (VPC) | Virtual Network |
| Amazon CloudWatch | Azure Monitor |
These are illustrative examples of services with broadly comparable capabilities. Their presence in the examined billing records has not been verified for every service listed.
These services provide broadly comparable capabilities, but they are not identical in functionality or billing structure.
Standardization should preserve the original service names while allowing services to be grouped under common analytical categories where appropriate.

### 5.4 Importance of Common Field Representation

Using common FOCUS fields makes it easier to:
- Compare AWS and Azure costs.
- Analyze spending across multiple cloud providers.
- Group costs by service, resource, and billing period.
- Build unified cloud cost dashboards.
- Support cross-cloud cost analysis and reporting.
The common field structure provides a foundation for integrating multi-cloud billing information into a single analytical system.

## 6. FOCUS Standardization and Transformation Considerations

### 6.1 Purpose of Standardization

AWS and Azure use different billing formats, field names, service descriptions, and resource identification methods.
To perform multi-cloud cost analysis, billing records must be represented using a common structure.
FOCUS 1.0 provides standardized billing fields that help organize information from different cloud providers.

### 6.2 Common Field Standardization

The following fields are important when preparing AWS and Azure billing records for a common FOCUS representation.
| Standardized Field | Purpose |
|---|---|
| ProviderName | Identifies the source cloud provider. |
| BillingAccountId | Identifies the billing account. |
| BillingCurrency | Maintains the currency associated with the cost. |
| BilledCost | Represents the billed cost. |
| EffectiveCost | Represents the effective cost. |
| ChargePeriodStart | Standardizes the beginning of the charge period. |
| ChargePeriodEnd | Standardizes the end of the charge period. |
| ServiceName | Identifies the cloud service. |
| ResourceId | Identifies the associated resource. |
| ResourceType | Describes the resource type. |
| RegionId | Identifies the cloud region. |
| PricingCategory | Describes the pricing category. |

### 6.3 Transformations Required

The following transformations may be required when integrating billing information from AWS and Azure.

1. **Field Mapping:** Identify the corresponding source field for each required FOCUS field.
2. **Data Type Standardization:** Convert dates, numeric cost values, and quantities into consistent data types.
3. **Currency Consistency:** Preserve the original billing currency and apply currency conversion only when required for consolidated reporting.
4. **Date Standardization:** Represent charge-period start and end values consistently, including timezone handling.
5. **Service Classification:** Group provider-specific service names into common analytical categories without losing the original service names.
6. **Missing Value Handling:** Identify null or unavailable values and avoid inserting unsupported information.
7. **Resource Identification:** Preserve original resource identifiers and use consistent resource-type classifications where possible.

### 6.4 Cost Field Considerations

Cost fields must be mapped according to their actual meanings rather than based only on similar names.

- BilledCost and EffectiveCost represent different cost concepts in FOCUS.
- Commitment discounts and pricing arrangements may affect effective cost calculations.
- Actual and amortized billing views should not be treated as interchangeable.
- Cost values must retain their associated billing currency.
- Zero and negative cost values should be preserved and investigated using charge information rather than automatically removed.

### 6.5 Handling Provider-Specific Information

Provider-specific fields should be retained when they contain useful information that is not represented by common FOCUS fields.
For Azure, examples include X_CostCenter, X_InvoiceSectionId, and X_ResourceGroupName.
For AWS, provider-specific resource and billing attributes should also be preserved when available in the source dataset.
This approach supports standardized analysis while retaining important provider-level details.

## 7. Data Quality and Validation Observations

### 7.1 Missing and Empty Values

During the initial examination of Azure billing datasets, several columns were found to contain empty values.
In the Azure stable FOCUS dataset, examples include:
- ChargeClass
- CommitmentDiscountId
- CommitmentDiscountName
- CommitmentDiscountStatus
- CommitmentDiscountType
- X_CustomerName
- X_InvoiceId
- X_InvoiceIssuerId
- X_ResellerId
- X_ResellerName
- Several SKU-related extension fields

The Azure preview FOCUS dataset also contains several columns with completely empty values, including some commitment discount, customer, invoice, reseller, and SKU-related fields.
Empty values may indicate that the information is unavailable, not applicable, or not populated in the examined export. They should not automatically be treated as errors.

### 7.2 Actual Cost and Amortized Cost Differences

The Azure Actual and Amortized billing datasets contain the same observed column structure.
However, the first five CostInBillingCurrency values checked in both datasets were different.
This demonstrates that actual and amortized billing views can represent different cost calculations.
Both datasets should therefore be treated as distinct billing views and should not be combined without understanding their cost definitions.

### 7.3 Cost Value Observations

The Azure stable FOCUS dataset was examined for the first five BilledCost and EffectiveCost values.
The observed values included:
- Small decimal values displayed in scientific notation.
- A zero cost value.
- A negative cost value.
The first five BilledCost and EffectiveCost values were identical in the examined sample. This observation is limited to those five records and does not establish that both fields are identical throughout the dataset.
The AWS sample records also contained different BilledCost values, including a zero value.
Zero and negative values should be retained during initial analysis until their billing explanations are understood.

### 7.4 Currency and Provider Observations

The first five records of the AWS sample dataset contained:
- ProviderName: AWS
- BillingCurrency: USD
The first five records of the Azure stable FOCUS dataset contained:
- ProviderName: Microsoft
- BillingCurrency: USD
These observations confirm the provider and currency values in the examined samples.

### 7.5 Validation Considerations

The following checks are important when preparing standardized billing data:

1. Verify that the provider name is correctly identified.
2. Check that billing currencies are populated and valid.
3. Verify that cost fields contain valid numeric values.
4. Check charge-period start and end dates.
5. Identify missing resource and service information.
6. Check whether resource identifiers are preserved.
7. Examine zero and negative cost records.
8. Verify that provider-specific fields are retained where required.
9. Check that AWS and Azure records follow the intended common FOCUS structure.
These checks help improve data consistency and reliability before loading the records into the analytical database.

### 7.6 Scope of Initial Validation

The observations in this document are based on dataset headers, reported column-level observations, and selected sample records.
They represent an initial dataset examination and should not be interpreted as complete row-level validation or a full reconciliation of AWS and Azure billing totals.

## 8. Conclusion

The initial analysis of AWS and Azure billing datasets helped identify their common billing concepts, provider-specific fields, and data quality characteristics.
The AWS sample dataset contains FOCUS-style billing information for services such as Amazon EC2, Amazon VPC, and Amazon CloudWatch. The Azure datasets provide actual, amortized, and FOCUS-formatted billing information.
Although both providers use different service names and provider-specific attributes, common billing concepts such as provider name, billing account, currency, billed cost, effective cost, service name, resource ID, and charge period can be represented using standardized FOCUS fields.
The analysis also identified missing values, differences between actual and amortized costs, and variations in cost records. These observations highlight the importance of correct field mapping, data type standardization, cost validation, and preservation of provider-specific information.
This comparison provides a foundation for the next stage of FinOpsFlow: preparing AWS-to-FOCUS and Azure-to-FOCUS mapping documentation and integrating multi-cloud billing information into a common analytical structure.
