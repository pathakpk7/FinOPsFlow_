
# AWS PublisherName Source Investigation

## Dataset

- Source records: 163
- Source columns: 116

## Candidate Fields

- `bill_billing_entity`
- `bill_invoicing_entity`
- `line_item_product_code`
- `product`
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

## Direct Publisher Candidates

No direct publisher-related fields found.

## Final Decision

**UNRESOLVED_NO_DIRECT_SOURCE_FIELD**

No direct publisher, seller, vendor or manufacturer field exists in the available AWS CUR dataset. PublisherName cannot be populated defensibly from the current source evidence.

## Conclusion

No unsupported PublisherName fallback mapping was introduced.
Source billing data remains unchanged.
