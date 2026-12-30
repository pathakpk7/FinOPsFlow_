# Source reconciliation

Reconciliation run 2026-12-29 23:28   database: finopsflow.duckdb

## focus_full
- source file: `datasets/FOCUS-1.0/focus_data_table.csv.gz`
- size: 473.3 MB; SHA-256: `c198cda74cbde4b11b9be289815bda7e9ac62042f1d023ad9bc8fbf7bff1018c`
- file totals:  rows 5,488,359, EffectiveCost 74,923.44, BilledCost 103,121.71
- table `focus_full`: rows 5,488,359, EffectiveCost 74,923.44, BilledCost 103,121.71
- file vs table: **MATCH**

- file ListCost: 105,016.12
- table ListCost: 105,016.12
- file ContractedCost: 73,348.46
- table ContractedCost: 73,348.46
- ListCost and ContractedCost: **MATCH**
## aws_cross_cloud
- source file: `datasets/processed/cleaned/aws_focus_cross_cloud_aligned.parquet`
- size: 0.1 MB; SHA-256: `a24d481da6504f62ca0f537c744671d56be053694721bf6dbe18556b11d958e4`
- file totals:  rows 163, EffectiveCost -0.00, BilledCost -0.00
- table `aws_cross_cloud`: rows 163, EffectiveCost -0.00, BilledCost -0.00
- file vs table: **MATCH**

- file ListCost: 105,016.12
- table ListCost: 105,016.12
- file ContractedCost: 73,348.46
- table ContractedCost: 73,348.46
- ListCost and ContractedCost: **MATCH**
## azure_cross_cloud
- source file: `datasets/processed/cleaned/azure_focus_cross_cloud_aligned.parquet`
- size: 2.9 MB; SHA-256: `7e77f4a623f68df22b1f12ad55c9cc7fa231172c797b5b6e54402071fa0425ce`
- file totals:  rows 135,253, EffectiveCost 35,445.86, BilledCost 35,445.86
- table `azure_cross_cloud`: rows 135,253, EffectiveCost 35,445.86, BilledCost 35,445.86
- file vs table: **MATCH**

- file ListCost: 105,016.12
- table ListCost: 105,016.12
- file ContractedCost: 73,348.46
- table ContractedCost: 73,348.46
- ListCost and ContractedCost: **MATCH**
## azure_actual_aligned (reference)
- source file: `datasets/processed/cleaned/azure_focus_actual_schema_aligned.parquet`
- size: 2.9 MB; SHA-256: `7e77f4a623f68df22b1f12ad55c9cc7fa231172c797b5b6e54402071fa0425ce`
- file totals:  rows 135,253, EffectiveCost 35,445.86, BilledCost 35,445.86
- table `azure_actual_aligned`: rows 135,253, EffectiveCost 35,445.86, BilledCost 35,445.86
- file vs table: **MATCH**

- file ListCost: 105,016.12
- table ListCost: 105,016.12
- file ContractedCost: 73,348.46
- table ContractedCost: 73,348.46
- ListCost and ContractedCost: **MATCH**
## azure_amortized_aligned (not in the view)
- source file: `datasets/processed/cleaned/azure_focus_amortized_schema_aligned.parquet`
- size: 2.5 MB; SHA-256: `99e0bb66e335556086ee462886c93593e47998988fb414547796dc4419e304b6`
- file totals:  rows 135,271, EffectiveCost 36,040.60, BilledCost 36,040.60
- table `azure_amortized_aligned`: rows 135,271, EffectiveCost 36,040.60, BilledCost 36,040.60
- file vs table: **MATCH**

- file ListCost: 105,016.12
- table ListCost: 105,016.12
- file ContractedCost: 73,348.46
- table ContractedCost: 73,348.46
- ListCost and ContractedCost: **MATCH**
## focus_unified (view)
## Source date ranges and scope
- AWS: December 2026 (163 rows).
- Azure: June 2024 (135,253 rows).
- These datasets cover different billing periods; focus_unified is not a same-period provider comparison.
- focus_full is a separate public FOCUS 1.0 sample used for large-scale OLAP testing.

- definition (UNION ALL BY NAME of the core FOCUS columns):
```sql
CREATE VIEW focus_unified AS (SELECT CAST(ProviderName AS VARCHAR) AS ProviderName, CAST(BillingAccountId AS VARCHAR) AS BillingAccountId, CAST(SubAccountId AS VARCHAR) AS SubAccountId, CAST(timezone('UTC', ChargePeriodStart) AS TIMESTAMP) AS ChargePeriodStart, CAST(ChargeCategory AS VARCHAR) AS ChargeCategory, CAST(ServiceName AS VARCHAR) AS ServiceName, CAST(ServiceCategory AS VARCHAR) AS ServiceCategory, CAST(ResourceId AS VARCHAR) AS ResourceId, CAST(ResourceName AS VARCHAR) AS ResourceName, CAST(ResourceType AS VARCHAR) AS ResourceType, CAST(RegionName AS VARCHAR) AS RegionName, CAST(BillingCurrency AS VARCHAR) AS BillingCurrency, CAST(BilledCost AS DOUBLE) AS BilledCost, CAST(EffectiveCost AS DOUBLE) AS EffectiveCost, CAST(ListCost AS DOUBLE) AS ListCost, CAST(ContractedCost AS DOUBLE) AS ContractedCost, CAST(ConsumedQuantity AS DOUBLE) AS ConsumedQuantity, CAST(PricingUnit AS VARCHAR) AS PricingUnit, 'aws_cross_cloud' AS SourceTable FROM aws_cross_cloud) UNION ALL BY NAME (SELECT CAST(ProviderName AS VARCHAR) AS ProviderName, CAST(BillingAccountId AS VARCHAR) AS BillingAccountId, CAST(SubAccountId AS VARCHAR) AS SubAccountId, CAST(ChargePeriodStart AS TIMESTAMP) AS ChargePeriodStart, CAST(ChargeCategory AS VARCHAR) AS ChargeCategory, CAST(ServiceName AS VARCHAR) AS ServiceName, CAST(ServiceCategory AS VARCHAR) AS ServiceCategory, CAST(ResourceId AS VARCHAR) AS ResourceId, CAST(ResourceName AS VARCHAR) AS ResourceName, CAST(ResourceType AS VARCHAR) AS ResourceType, CAST(RegionName AS VARCHAR) AS RegionName, CAST(BillingCurrency AS VARCHAR) AS BillingCurrency, CAST(BilledCost AS DOUBLE) AS BilledCost, CAST(EffectiveCost AS DOUBLE) AS EffectiveCost, CAST(ListCost AS DOUBLE) AS ListCost, CAST(ContractedCost AS DOUBLE) AS ContractedCost, CAST(ConsumedQuantity AS DOUBLE) AS ConsumedQuantity, CAST(PricingUnit AS VARCHAR) AS PricingUnit, 'azure_cross_cloud' AS SourceTable FROM azure_cross_cloud);
```
- rows and cost by SourceTable:
  - `aws_cross_cloud`: rows 163, EffectiveCost -0.00, BilledCost -0.00
  - `azure_cross_cloud`: rows 135,253, EffectiveCost 35,445.86, BilledCost 35,445.86
- view total: rows 135,416, EffectiveCost 35,445.86, BilledCost 35,445.86
- sum of its source tables: rows 135,416, EffectiveCost 35,445.86, BilledCost 35,445.86
- view vs source tables: **MATCH**

OVERALL: ALL CHECKS MATCH (tolerance 0.01)