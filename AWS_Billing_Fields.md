AWS Billing Dataset – Field Understanding

1. Introduction

As part of the FinOpsFlow project, the billing dataset shared by the team was examined to understand its structure, available fields, and their purpose.
The dataset is named `focus_data_table.csv.gz`, and a corresponding SQL file, `focus_data_table.sql.gz`, was also provided.
The dataset contains approximately 46 columns and follows a FOCUS-style billing data structure. It includes information related to billing accounts, billing periods, charges, services, resources, usage, and costs.
Understanding these fields is important because they help identify where cloud expenditure occurs and provide the information required for cost analysis.

2. Dataset Files

The following files were provided for understanding the billing data:
File Name : Description
`focus_data_table.csv.gz` : Compressed CSV file containing billing records. 
`focus_data_table.sql.gz` : SQL dump containing the `focus_data_table` table structure and data. 

The CSV format is useful for inspecting and processing records, while the SQL format provides a database-oriented representation of the same table.

3. Understanding the Billing Fields

The billing dataset contains several categories of fields. Each category provides different information about cloud expenditure.

3.1 Billing Account Information

  These fields identify the account associated with the billing records.
  Field Name : Description 
  `BillingAccountId` : Unique identifier of the billing account. 
  `BillingAccountName` : Name associated with the billing account. 
  Purpose: These fields help identify which billing account is responsible for the recorded expenditure.

3.2 Billing Period Information

  These fields describe the time period associated with billing.
  Field Name : Description
  `BillingPeriodStart` : Starting date and time of the billing period. 
  `BillingPeriodEnd` : Ending date and time of the billing period. 
  `ChargePeriodStart` : Starting date and time of the period to which a charge applies. 
  `ChargePeriodEnd` : Ending date and time of the period to which a charge applies. 
  Purpose: These fields help organize billing records by time and support monthly or periodic cost analysis.

3.3 Cost Information

  These fields provide details about the charges recorded in the billing dataset.
   Field Name : Description 
  `BilledCost` : Amount charged for the billing record. 
  `BillingCurrency` : Currency in which the billing amount is recorded. 
  Purpose: These fields help understand the actual billed expenditure and the currency used for reporting.

3.4 Charge Information

  These fields describe the type and nature of a billing charge.
  Field Name : Description 
  `ChargeCategory` : Broad category of the charge, such as usage or purchase. 
  `ChargeClass` : Classification of the charge, where applicable. 
  `ChargeDescription` : Description explaining the charge. 
  `ChargeFrequency` : Frequency associated with the charge. 
  Purpose: These fields help distinguish different types of charges and understand why a particular amount appears in the bill.

3.5 Resource and Service Information

  These fields help identify the cloud resources and services associated with expenditure.
  Field Name : Description 
  `ResourceId` : Identifier of the resource associated with the billing record. 
  `AvailabilityZone` : Availability zone associated with the resource, when applicable. 
  `RegionId` : Identifier of the cloud region, where available. 
  `ServiceName` : Name of the cloud service associated with the charge. 
  `ServiceCategory` : Category to which the cloud service belongs. 
  Purpose: These fields help identify which services, regions, and resources contribute to cloud expenditure.

3.6 Commitment Discount Information

  These fields provide details about discounts associated with cloud usage commitments.
  Field Name : Description 
  `CommitmentDiscountCategory` : Category of the commitment discount. 
  `CommitmentDiscountId` : Identifier of the commitment discount. 
  `CommitmentDiscountName` : Name of the commitment discount. 
  `CommitmentDiscountStatus` : Status of the commitment discount, where available. 
  `CommitmentDiscountType` : Type of commitment discount. 
  Purpose:These fields help understand how commitment-based discounts are represented in billing records.

4. Importance of These Fields in FinOpsFlow

The billing fields provide the basic information required for cloud cost analysis.

They can help the project in the following ways:

1. Cost Monitoring: `BilledCost` helps measure the expenditure recorded in billing data.
2. Service-wise Analysis: `ServiceName` and `ServiceCategory` help identify services contributing to the total cost.
3. Resource-wise Analysis: `ResourceId` helps associate expenditure with individual cloud resources.
4. Time-based Analysis: Billing and charge period fields support analysis across different time periods.
5. Regional Analysis: Region-related fields help examine expenditure across cloud regions.
6. Discount Analysis: Commitment discount fields help understand the role of discounts in billing.

5. Role of FOCUS in the Project

FOCUS (FinOps Open Cost and Usage Specification) is an open specification that provides a common structure for cloud cost and usage data.
In a multi-cloud project such as FinOpsFlow, a common billing structure is useful because different cloud providers may represent billing information using different field names and formats.
The FOCUS structure helps organize cost and usage information consistently, making it easier to compare and analyze billing data from different providers.
The supplied `focus_data_table` dataset already has FOCUS-style field names. Therefore, it should be examined as a supplied structured dataset rather than described as raw AWS billing data that has already been converted by our team.

6. Initial Observations

Based on the available dataset structure, the following observations were made:

- The dataset contains approximately 46 columns.
- It includes billing account and billing period information.
- It provides charge and cost-related fields.
- It contains resource and service identification fields.
- It includes commitment discount-related information.
- Both CSV and SQL versions were provided for inspection.
- The available fields can support further investigation of cloud expenditure.

7. Limitations and Points to Verify

Some details need to be confirmed before performing detailed cost analysis:

- The exact cloud provider represented by the `focus_data_table` records should be confirmed using the `ProviderName` values or the dataset source information.
- The billing currency should be checked from the actual records before calculating or comparing costs.
- The meaning and availability of optional fields may vary between billing records.
- The dataset should be checked for missing values, duplicate records, and inconsistent data before analysis.
- The dataset should not automatically be treated as a raw AWS Cost and Usage Report (CUR), because the supplied file already uses FOCUS-style field names.

8. Conclusion

The examination of the supplied `focus_data_table` dataset provided an initial understanding of its billing structure and important fields.
The available information covers billing accounts, billing periods, costs, charges, services, resources, regions, and commitment discounts.

This understanding forms the foundation for the next stages of FinOpsFlow, where billing data from different cloud providers can be examined, standardized where necessary, and used for cost analysis and reporting.
