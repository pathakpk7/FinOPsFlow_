# AWS FOCUS Mandatory Metadata Gap Assessment

## Dataset Overview

- AWS records: 163
- FOCUS records: 163

## Field-Level Assessment

### PublisherName

- Total records: 163
- Populated: 0
- Missing: 163
- Completeness: 0.0%
- Status: UNRESOLVED_NO_DEFENSIBLE_FALLBACK

Source assessment:

publisher_name: NOT AVAILABLE | product_publisher: NOT AVAILABLE | seller_name: NOT AVAILABLE | vendor_name: NOT AVAILABLE | bill_invoicing_entity: 163/163 | bill_billing_entity: 163/163

### ServiceCategory

- Total records: 163
- Populated: 135
- Missing: 28
- Completeness: 82.82%
- Status: UNRESOLVED_NO_DEFENSIBLE_FALLBACK

Source assessment:

product_product_family: 135/163 | product_servicecode: 140/163 | line_item_product_code: 163/163 | product_name: NOT AVAILABLE

## Conclusion

PublisherName and ServiceCategory were assessed against
the available AWS source fields.

No unsupported fallback mappings were introduced.

Missing values remain explicitly documented.

Further source investigation or an approved mapping
rule is required before these gaps can be considered resolved.