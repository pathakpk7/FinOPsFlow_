AWS CUR 2.0 to FOCUS 1.0 Field Mapping

## 1. Introduction

This document describes the mapping of Amazon Web Services (AWS) Cost and Usage Report (CUR) 2.0 data to the FinOps Open Cost and Usage Specification (FOCUS) 1.0 format.

The purpose of this mapping is to understand how AWS billing fields correspond to standardized FOCUS fields and identify the transformations required to normalize AWS billing data.

FOCUS provides a common structure for cloud billing data. However, converting CUR 2.0 into FOCUS 1.0 is not simply a process of renaming columns. Some fields require calculations, conditional transformations, or information that may not be available in the source dataset.

This document is based on:

- The actual AWS CUR 2.0 Parquet dataset inspected for the FinOpsFlow project.
- The source schema obtained using PyArrow.
- The nested map keys observed in the inspected records.
- The official FOCUS 1.0 specification.
- AWS documentation for CUR 2.0 and FOCUS 1.0 with AWS columns.

## 2. Source Dataset Details

| Property | Details |
|---|---|
| Cloud Provider | Amazon Web Services (AWS) |
| Source Format | AWS Cost and Usage Report (CUR) 2.0 |
| File Format | Parquet |
| Compression | Snappy |
| Inspected File | `FinOpsFlow_AWS_CUR-00001.snappy.parquet` |
| Inspected Records | 163 |
| Schema Inspection Tool | PyArrow |
| Target Standard | FOCUS 1.0 |

**Important:** The inspected file contains 163 records. The observations about populated fields and empty nested maps in this document apply to this particular file, not to every AWS CUR 2.0 export.

## 3. AWS CUR 2.0 Source Schema

The inspected Parquet file contains fields grouped into the following categories.

### 3.1 Bill Fields

| AWS CUR 2.0 Field | Description |
|---|---|
| `bill_bill_type` | Type of bill |
| `bill_billing_entity` | AWS billing entity |
| `bill_billing_period_end_date` | End of the billing period |
| `bill_billing_period_start_date` | Start of the billing period |
| `bill_invoice_id` | Invoice identifier |
| `bill_invoicing_entity` | Entity responsible for invoicing |
| `bill_payer_account_id` | Payer account identifier |
| `bill_payer_account_name` | Payer account name |

### 3.2 Identity Fields

| AWS CUR 2.0 Field | Description |
|---|---|
| `identity_line_item_id` | Unique identifier for a line item |
| `identity_time_interval` | Time interval associated with the line item |

### 3.3 Line Item Fields

| AWS CUR 2.0 Field | Description |
|---|---|
| `line_item_availability_zone` | Availability Zone associated with the charge |
| `line_item_blended_cost` | Cost calculated using the blended rate |
| `line_item_blended_rate` | Blended rate for the usage |
| `line_item_currency_code` | Currency used for the line item |
| `line_item_legal_entity` | Seller of record |
| `line_item_line_item_description` | Description of the line item |
| `line_item_line_item_type` | Type of charge |
| `line_item_net_unblended_cost` | Actual cost after applicable discounts, when available |
| `line_item_net_unblended_rate` | Actual rate after applicable discounts, when available |
| `line_item_normalization_factor` | Normalization factor for eligible usage |
| `line_item_normalized_usage_amount` | Usage expressed in normalized units |
| `line_item_operation` | AWS operation associated with the charge |
| `line_item_product_code` | AWS product code |
| `line_item_resource_id` | Resource identifier |
| `line_item_tax_type` | Type of tax |
| `line_item_unblended_cost` | Cost calculated using the unblended rate |
| `line_item_unblended_rate` | Rate charged for the line item |
| `line_item_usage_account_id` | Account that used the service |
| `line_item_usage_account_name` | Name of the account that used the service |
| `line_item_usage_amount` | Amount of usage |
| `line_item_usage_end_date` | End of the usage period |
| `line_item_usage_start_date` | Start of the usage period |
| `line_item_usage_type` | Description of the usage type |
| `line_item_user_identifier` | Workforce user identifier, when available |

### 3.4 Pricing Fields

| AWS CUR 2.0 Field | Description |
|---|---|
| `pricing_currency` | Pricing currency |
| `pricing_lease_contract_length` | Lease or contract duration |
| `pricing_offering_class` | Offering class |
| `pricing_public_on_demand_cost` | Public On-Demand cost |
| `pricing_public_on_demand_rate` | Public On-Demand rate |
| `pricing_purchase_option` | Purchase option |
| `pricing_rate_code` | Pricing rate code |
| `pricing_rate_id` | Pricing rate identifier |
| `pricing_term` | Pricing term |
| `pricing_unit` | Unit used for pricing |

### 3.5 Product Fields

The source contains both individual product fields and a nested `product` map.

Individual product fields include:

- `product_comment`
- `product_fee_code`
- `product_fee_description`
- `product_from_location`
- `product_from_location_type`
- `product_from_region_code`
- `product_instance_family`
- `product_instance_type`
- `product_instancesku`
- `product_location`
- `product_location_type`
- `product_operation`
- `product_pricing_unit`
- `product_product_family`
- `product_region_code`
- `product_servicecode`
- `product_sku`
- `product_to_location`
- `product_to_location_type`
- `product_to_region_code`
- `product_usagetype`

The nested product map contained the following keys in the inspected records:

`apitype`, `availability`, `durability`, `group`, `group_description`, `message_delivery_frequency`, `message_delivery_order`, `product_name`, `queue_type`, `region`, `servicename`, `storage_class`, `transfer_type`, `volume_type`.

### 3.6 Reservation Fields

The inspected dataset includes reservation-related fields such as:

- `reservation_amortized_upfront_cost_for_usage`
- `reservation_amortized_upfront_fee_for_billing_period`
- `reservation_effective_cost`
- `reservation_net_effective_cost`
- `reservation_recurring_fee_for_usage`
- `reservation_reservation_a_r_n`
- `reservation_start_time`
- `reservation_end_time`
- `reservation_unused_quantity`
- `reservation_unused_recurring_fee`
- `reservation_total_reserved_units`

Other reservation fields are also present in the source schema.

### 3.7 Savings Plan Fields

The inspected dataset includes:

- `savings_plan_amortized_upfront_commitment_for_billing_period`
- `savings_plan_recurring_commitment_for_billing_period`
- `savings_plan_savings_plan_effective_cost`
- `savings_plan_net_savings_plan_effective_cost`
- `savings_plan_savings_plan_a_r_n`
- `savings_plan_offering_type`
- `savings_plan_payment_option`
- `savings_plan_purchase_term`
- `savings_plan_start_time`
- `savings_plan_end_time`
- `savings_plan_total_commitment_to_date`
- `savings_plan_used_commitment`

### 3.8 Nested Map Fields

The source schema also contains:

| Nested Field | Purpose |
|---|---|
| `cost_category` | Cost category information |
| `discount` | Discount information |
| `product` | Product attributes |
| `resource_tags` | Resource tag information |
| `tags` | Tag information |

The inspected 163 records contained product map keys, but no keys were found in the `discount`, `resource_tags`, `cost_category`, or `tags` maps.

This does not mean these fields are never populated in AWS CUR 2.0. Their availability depends on the billing data and export configuration.

## 4. FOCUS 1.0 Mapping Methodology

Each target field is classified using the following mapping categories.

| Mapping Type | Meaning |
|---|---|
| Direct Mapping | The source field represents the same information as the FOCUS field. |
| Derived Mapping | The FOCUS value must be obtained through a transformation or combination of source fields. |
| Conditional Mapping | The mapping depends on the charge type, pricing model, or availability of source information. |
| Not Available | The required information is not present in the inspected source schema. |
| Requires Validation | A possible source field exists, but its meaning or transformation must be verified before use. |

A source field should not be mapped to a FOCUS field solely because their names appear similar. The meaning, data type, allowed values, and cost calculation rules must also match.

## 5. AWS CUR 2.0 to FOCUS 1.0 Field Mapping

### 5.1 Billing and Account Information

| FOCUS 1.0 Field | AWS CUR 2.0 Source Field | Mapping Type | Explanation |
|---|---|---|---|
| `BillingAccountId` | `bill_payer_account_id` | Direct | Identifies the AWS payer account. |
| `BillingAccountName` | `bill_payer_account_name` | Direct | Provides the payer account name. |
| `BillingCurrency` | `line_item_currency_code` | Direct | Provides the currency associated with the charge. |
| `BillingPeriodStart` | `bill_billing_period_start_date` | Direct | Provides the start of the billing period. |
| `BillingPeriodEnd` | `bill_billing_period_end_date` | Direct | Provides the end of the billing period. |
| `InvoiceIssuerName` | `bill_invoicing_entity` | Direct candidate | Identifies the invoicing entity; validate non-null values and meaning. |
| `SubAccountId` | `line_item_usage_account_id` | Direct | Identifies the account that used the service. |
| `SubAccountName` | `line_item_usage_account_name` | Direct | Provides the name of the usage account. |
| `ProviderName` | Constant value `AWS` | Derived | Identifies AWS as the cloud service provider. |
| `PublisherName` | No universally reliable source field | Not Available / Requires Validation | The publisher may differ from the provider, particularly for Marketplace offerings. |

### 5.2 Charge and Usage Information

| FOCUS 1.0 Field | AWS CUR 2.0 Source Field | Mapping Type | Explanation |
|---|---|---|---|
| `AvailabilityZone` | `line_item_availability_zone` | Direct | Identifies the Availability Zone. |
| `ChargeDescription` | `line_item_line_item_description` | Direct | Provides a human-readable description of the charge. |
| `ChargePeriodStart` | `line_item_usage_start_date` | Direct candidate | Provides the inclusive start of the usage period. Validate non-usage charge scenarios. |
| `ChargePeriodEnd` | `line_item_usage_end_date` | Direct candidate | Provides the exclusive end of the usage period. Validate non-usage charge scenarios. |
| `ChargeCategory` | `line_item_line_item_type`, `line_item_tax_type`, and related charge information | Derived | Requires a rule-based classification into FOCUS charge categories. |
| `ChargeClass` | Billing-period and charge-correction information | Derived / Requires Validation | Must identify corrections to previously invoiced billing periods. |
| `ChargeFrequency` | Line item type, pricing term, and purchase information | Derived | Requires classification into valid FOCUS frequency values. |

**Important:** AWS CUR line item types must not be copied directly into `ChargeCategory`. AWS types such as `Usage`, `DiscountedUsage`, `RIFee`, `SavingsPlanUpfrontFee`, `Credit`, `Refund`, and `Tax` describe different billing events. They must be interpreted according to the FOCUS definitions.

FOCUS `ChargeCategory` uses the standardized values:

- `Usage`
- `Purchase`
- `Tax`
- `Credit`
- `Adjustment`

A mapping rule must classify each AWS line item into the correct FOCUS value. For example, a tax line item belongs to `Tax`, while a commitment purchase belongs to `Purchase`. Refunds must be classified according to the nature of the original charge rather than automatically treating every refund as a credit.

### 5.3 Cost Information

| FOCUS 1.0 Field | AWS CUR 2.0 Source Field | Mapping Type | Explanation |
|---|---|---|---|
| `BilledCost` | `line_item_unblended_cost`, `line_item_net_unblended_cost` | Conditional / Requires Validation | The correct billed amount must follow FOCUS invoicing semantics. A single unconditional source-column selection is not sufficient. |
| `EffectiveCost` | Reservation and Savings Plan effective-cost fields | Conditional / Derived | Requires commitment amortization and charge-type-specific handling. |
| `ContractedCost` | No standardized cost field in the inspected schema | Not Available | Requires the contracted price and pricing quantity, or a supported standardized cost export. |
| `ContractedUnitPrice` | No standardized contracted unit-price field in the inspected schema | Not Available | Cannot be reliably calculated from the available fields alone. |
| `ListCost` | `pricing_public_on_demand_cost` | Requires Validation | Public On-Demand cost is not automatically equivalent to FOCUS ListCost for every product and pricing situation. |
| `ListUnitPrice` | `pricing_public_on_demand_rate` | Requires Validation | Must be checked against FOCUS list-price semantics and the relevant pricing unit. |

**Cost mapping rules:**

1. `BilledCost` represents the charge used as the basis for invoicing, including applicable reduced rates and discounts but excluding amortization of relevant purchases paid to cover future eligible charges.
2. `EffectiveCost` represents the cost after applicable discounts and the allocation of relevant prepaid commitment costs.
3. `line_item_blended_cost` must not automatically be used as `BilledCost`. It represents an organizational blended-rate calculation.
4. `line_item_unblended_cost` and `line_item_net_unblended_cost` must not be combined or selected indiscriminately. The net field is conditional on discounts being present.
5. Reservation and Savings Plan effective-cost fields apply to different commitment scenarios. A transformation must account for the relevant line item type and avoid counting commitment costs twice.
6. Cost totals must be validated against the appropriate AWS billing totals and FOCUS cost definitions.

The inspected source schema does not contain the optional standardized `cost_analytics_` fields. AWS introduced standardized cost and rate columns for CUR 2.0 exports in November 2026. These columns can provide a more consistent basis for billed, effective, list, and contracted cost calculations when the export is configured to include them.

Therefore, the project must not claim that the inspected dataset already contains those standardized cost fields.

### 5.4 Pricing and Quantity Information

| FOCUS 1.0 Field | AWS CUR 2.0 Source Field | Mapping Type | Explanation |
|---|---|---|---|
| `PricingQuantity` | `line_item_usage_amount` | Requires Validation | Must represent the quantity used or purchased for pricing calculations. |
| `PricingUnit` | `pricing_unit` | Direct candidate | Provides the unit used for pricing; validate against the target FOCUS unit. |
| `ConsumedQuantity` | `line_item_usage_amount` | Requires Validation | May represent the billed quantity rather than the actual consumed quantity in certain AWS services. |
| `ConsumedUnit` | `pricing_unit` or `product_pricing_unit` | Requires Validation | The correct unit must be confirmed for the relevant service and usage measurement. |
| `PricingCategory` | `pricing_purchase_option`, `pricing_term`, and commitment information | Derived | Must be classified using FOCUS pricing-category rules. |

**Important distinction between PricingQuantity and ConsumedQuantity:**

These two FOCUS fields represent different concepts.

- `PricingQuantity` represents the quantity used to calculate the price.
- `ConsumedQuantity` represents the quantity of the resource or service actually consumed.

They may have the same value for some AWS usage records, but they must not automatically be treated as identical.

AWS also documents a conformance limitation where `ConsumedQuantity` may reflect the quantity charged, including minimum charge quantities, rather than the actual consumption.

Consequently, the project must validate both fields independently and must not copy `line_item_usage_amount` into both FOCUS columns without checking the service-specific measurement.

### 5.5 Product, Service, and Resource Information

| FOCUS 1.0 Field | AWS CUR 2.0 Source Field | Mapping Type | Explanation |
|---|---|---|---|
| `ServiceName` | Nested `product` map: `product_name` and `servicename` | Requires Validation | Extract the appropriate product display name using a consistent rule. |
| `ServiceCategory` | `product_product_family` | Requires Validation | Product family may help classify services but is not automatically identical to the FOCUS service category. |
| `RegionId` | `product_region_code` | Direct candidate | Provides the region identifier. |
| `RegionName` | Nested `product` map: `region` | Requires Validation | Extract and validate the region display name. |
| `ResourceId` | `line_item_resource_id` | Direct | Identifies the resource associated with the charge. |
| `ResourceName` | No universal direct source field | Not Available | Requires a separate resource inventory or supported product metadata. |
| `ResourceType` | Product attributes such as `product_instance_type` and `product_product_family` | Derived / Requires Validation | Must classify the type of resource associated with the charge. |
| `SkuId` | `product_sku` | Direct candidate | Provides the AWS product SKU identifier. |
| `SkuPriceId` | `pricing_rate_id` or `pricing_rate_code` | Requires Validation | The identifier must be confirmed against the FOCUS SKU price definition. |

**Service name rule:** The nested product map contains both `product_name` and `servicename` keys in the inspected dataset. The transformation must inspect their actual values and select a consistent display-name rule. `line_item_product_code` and `product_servicecode` are service/product codes, not interchangeable display names.

### 5.6 Commitment Discount Information

| FOCUS 1.0 Field | AWS CUR 2.0 Source Field | Mapping Type | Explanation |
|---|---|---|---|
| `CommitmentDiscountCategory` | Reservation and Savings Plan information | Derived | Must distinguish usage-based and spend-based commitment discounts. |
| `CommitmentDiscountId` | `reservation_reservation_a_r_n` or `savings_plan_savings_plan_a_r_n` | Conditional | Select the identifier according to the applicable commitment type. |
| `CommitmentDiscountName` | No reliable direct name field in the inspected schema | Not Available | Requires an additional lookup or supported source field. |
| `CommitmentDiscountStatus` | Reservation/Savings Plan fields and line item type | Derived | Must identify whether a commitment discount is used or unused. |
| `CommitmentDiscountType` | Reservation and Savings Plan information | Derived | Must identify the applicable commitment type, such as Reserved Instance or Savings Plan. |

Commitment-related fields require special handling because AWS represents Reserved Instances and Savings Plans through multiple line item types and supporting fields.

A single source column cannot represent all commitment information. The transformation must identify the commitment type, relevant identifier, usage status, and associated effective cost before generating the corresponding FOCUS fields.

### 5.7 AWS-Specific Extension Fields

AWS FOCUS 1.0 provides five additional AWS-specific fields.

| FOCUS AWS Extension Field | AWS CUR 2.0 Source Field | Mapping Type | Explanation |
|---|---|---|---|
| `x_CostCategories` | `cost_category` map | Direct / Extraction | Contains cost category key-value pairs. |
| `x_Discounts` | `discount` map | Direct / Extraction | Contains discount information. |
| `x_Operation` | `line_item_operation` | Direct | Identifies the AWS operation. |
| `x_ServiceCode` | `product_servicecode` | Direct | Identifies the AWS service code. |
| `x_UsageType` | `line_item_usage_type` | Direct | Identifies the AWS usage type. |

The AWS-specific fields must retain the `x_` prefix because they are provider-specific extensions rather than standard FOCUS columns.

**Observed dataset condition:** The `cost_category` and `discount` maps contained no keys across the 163 inspected records. They must therefore be handled as empty or null map values for those records, not populated with invented information.

## 6. Fields Requiring Additional Data or Transformation

The following fields cannot be treated as simple direct mappings from the inspected CUR 2.0 schema.

| FOCUS Field | Reason |
|---|---|
| `BilledCost` | Requires correct invoice-cost semantics and conditional discount handling. |
| `EffectiveCost` | Requires commitment amortization and charge-type-specific calculations. |
| `ContractedCost` | Requires contracted unit price and pricing quantity or standardized cost data. |
| `ContractedUnitPrice` | Not directly available in the inspected schema. |
| `ListCost` | Public On-Demand cost must be validated against FOCUS ListCost. |
| `ListUnitPrice` | Public On-Demand rate must be validated against FOCUS ListUnitPrice. |
| `ChargeCategory` | Requires mapping from AWS line item types to FOCUS categories. |
| `ChargeClass` | Requires identification of corrections to previously invoiced periods. |
| `PricingQuantity` | Requires validation against the actual pricing unit and charge type. |
| `ConsumedQuantity` | May represent billed quantity rather than actual consumption. |
| `CommitmentDiscountStatus` | Requires commitment usage and unused-commitment logic. |
| `ServiceName` | Requires consistent extraction from nested product attributes. |
| `PublisherName` | May require additional Marketplace publisher information. |
| `ResourceName` | Requires resource metadata beyond the inspected CUR schema. |

These fields must be handled through explicit transformation rules, additional source information, or documented null handling. They must not be assigned guessed values merely to fill the target schema.

## 7. Data Transformation Requirements

The following transformations are required when preparing the normalized FOCUS dataset.

### 7.1 Field Extraction

- Extract values from the nested `product` map.
- Extract cost category and discount information from their respective maps when populated.
- Preserve the original source values for traceability.
- Handle empty maps and missing values without creating artificial data.

### 7.2 Data Type Standardization

- Convert cost and quantity fields to appropriate decimal or numeric types.
- Convert date and time fields to a consistent timestamp format.
- Standardize text fields and identifiers.
- Preserve currency information for all cost calculations.

### 7.3 Charge Classification

- Map AWS line item types into the allowed FOCUS `ChargeCategory` values.
- Identify corrections separately from regular charges.
- Distinguish usage charges from purchases, taxes, credits, and adjustments.
- Validate the resulting categories against FOCUS 1.0 allowed values.

### 7.4 Cost Calculation

- Apply the correct billed-cost calculation.
- Calculate effective cost using the applicable commitment and amortization information.
- Avoid double-counting Reserved Instance or Savings Plan charges.
- Keep billing currency consistent.
- Validate cost calculations against source billing totals.

### 7.5 Commitment Handling

- Identify Reserved Instance and Savings Plan records.
- Extract the appropriate commitment identifier.
- Determine used and unused commitment amounts.
- Apply the appropriate effective-cost calculation.
- Avoid assigning commitment details to unrelated line items.

### 7.6 Missing Value Handling

- Preserve legitimate null values.
- Do not replace missing identifiers or prices with invented values.
- Record unavailable fields and the reason for their absence.
- Distinguish between an empty source map and a missing source column.

## 8. Data Validation Checklist

The normalized dataset should pass the following checks before it is accepted.

| No. | Validation Check | Expected Result |
|---|---|---|
| 1 | Source record count | Matches the input record count unless documented transformations change row granularity. |
| 2 | Billing account identifiers | Correctly populated where available. |
| 3 | Billing currency | Valid currency values are retained. |
| 4 | Billing period | Start and end timestamps are valid. |
| 5 | Charge period | Start and end timestamps follow the required period semantics. |
| 6 | Charge category | Contains only allowed FOCUS values. |
| 7 | Charge class | Corrections are identified according to FOCUS rules. |
| 8 | Cost fields | Values follow the corresponding FOCUS cost definitions. |
| 9 | Pricing quantity | Validated independently from consumed quantity. |
| 10 | Consumed quantity | Checked against the available usage measurement. |
| 11 | Pricing unit | Consistent with the associated pricing quantity. |
| 12 | Service information | Extracted consistently from product attributes. |
| 13 | Resource identifiers | Retained where available in the source. |
| 14 | Commitment fields | Correctly associated with relevant commitment records. |
| 15 | AWS extension fields | Retain their original AWS-specific meaning. |
| 16 | Null values | Handled without introducing fabricated data. |
| 17 | Cost reconciliation | Aggregated costs are checked against the appropriate AWS billing totals. |
| 18 | FOCUS compliance | Target fields and values are checked against FOCUS 1.0 requirements. |

## 9. Important Mapping Limitations

The following limitations were identified during the source-schema inspection and mapping review.

1. **Limited sample size:** The inspected Parquet file contains 163 records. The mapping should be tested against the complete billing dataset before production use.

2. **Nested map availability:** The inspected `discount`, `cost_category`, `resource_tags`, and `tags` maps contained no keys. Their availability must be checked again when additional billing data is used.

3. **Cost calculation complexity:** BilledCost and EffectiveCost have different meanings. They require appropriate discount, purchase, and commitment handling.

4. **Quantity differences:** PricingQuantity and ConsumedQuantity represent different measurements and must be validated separately.

5. **Commitment handling:** Reserved Instances and Savings Plans require separate treatment because their billing structures and amortization information differ.

6. **Missing standardized cost fields:** The inspected schema does not contain the optional `cost_analytics_` standardized cost and rate fields.

7. **Product metadata:** Some FOCUS fields, such as ResourceName and PublisherName, may require additional source information.

8. **Provider-specific information:** AWS extension fields must be retained separately from standard FOCUS fields.

## 10. Conclusion

The AWS CUR 2.0 dataset contains billing, account, usage, pricing, product, reservation, and Savings Plan information that can be used to create a FOCUS 1.0-compatible dataset.

Several fields support direct mapping, while others require extraction, derivation, conditional rules, or additional information. Cost fields and commitment-related fields require particular care because their meanings are not interchangeable.

The mapping documented here provides the source-field inventory, proposed transformation approach, and validation requirements for the AWS normalization stage of FinOpsFlow.

The final normalized dataset must be validated against FOCUS 1.0 requirements and reconciled with the appropriate AWS billing totals before it is considered complete.

## 11. References

1. AWS Documentation – [FOCUS 1.0 with AWS Columns](https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-focus-1-0-aws-columns.html)

2. AWS Documentation – [FOCUS 1.0 with AWS Columns Table](https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-focus-1-0-aws.html)

3. AWS Documentation – [AWS CUR 2.0 Line Item Columns](https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2-line-item.html)

4. AWS Documentation – [AWS CUR 2.0 Table Dictionary](https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-cur2.html)

5. AWS Documentation – [FOCUS 1.0 Conformance Gaps](https://docs.aws.amazon.com/cur/latest/userguide/table-dictionary-focus-1-0-aws-conformance.html)

6. FOCUS Specification – [FOCUS 1.0](https://focus.finops.org/docs/specification/v1-0/)

7. FOCUS Specification – [Pricing Quantity](https://focus.finops.org/docs/specification/v1-0/columns/pricing-quantity/)

8. FOCUS Specification – [Consumed Quantity](https://focus.finops.org/docs/specification/v1-0/columns/consumed-quantity/)

9. AWS Announcement – [Standardized Cost and Rate Columns in CUR 2.0](https://aws.amazon.com/about-aws/whats-new/2026/11/aws-cur-cost-explorer/)
