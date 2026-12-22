
# AWS CUR to FOCUS 1.0 Transformation
## Final Validation Findings

### 1. Project Overview

The AWS CUR dataset was transformed into a unified FOCUS-oriented
output using the FinOpsFlow transformation pipeline.

- Source records: 163
- Transformed records: 163
- Transformation output: `aws_focus_transformed.parquet`
- CSV output: `aws_focus_transformed.csv`
- Validation date: 2026-12-17

### 2. Validation Summary

| Status | Checks |
|---|---:|
| PASS | 27 |
| FAIL | 3 |
| REVIEW | 1 |
| Total | 31 |

### 3. Mandatory Field Validation

| Field | Populated | Missing | Completeness | Status |
|---|---:|---:|---:|---|
| BilledCost | 163 | 0 | 100.0% | PASS |\n| BillingAccountId | 163 | 0 | 100.0% | PASS |\n| BillingCurrency | 163 | 0 | 100.0% | PASS |\n| BillingPeriodEnd | 163 | 0 | 100.0% | PASS |\n| BillingPeriodStart | 163 | 0 | 100.0% | PASS |\n| ChargeCategory | 163 | 0 | 100.0% | PASS |\n| ChargePeriodEnd | 163 | 0 | 100.0% | PASS |\n| ChargePeriodStart | 163 | 0 | 100.0% | PASS |\n| EffectiveCost | 163 | 0 | 100.0% | PASS |\n| InvoiceIssuerName | 163 | 0 | 100.0% | PASS |\n| ProviderName | 163 | 0 | 100.0% | PASS |\n| PublisherName | 0 | 163 | 0.0% | FAIL |\n| ServiceCategory | 135 | 28 | 82.82% | FAIL |\n| ServiceName | 163 | 0 | 100.0% | PASS |\n
### 4. Financial Validation

- BilledCost source reconciliation: PASS.
- AWS source total and FOCUS output total match.
- Absolute reconciliation difference: 0.
- Negative billing values were preserved.
- EffectiveCost numerical comparison: PASS.
- EffectiveCost semantic interpretation: REVIEW REQUIRED.

### 5. Charge Category Validation

| ChargeCategory | Records |
|---|---:|
| Usage | 113 |
| Credit | 27 |
| Tax | 23 |

### 6. Quantity Validation

The category-specific quantity rules passed:

- Usage records retain consumed quantity and unit.
- Credit records have NULL consumed quantity and unit.
- Tax records have NULL consumed quantity, consumed unit,
  pricing quantity and pricing unit.

### 7. Date Validation

All 163 records passed validation for:

- BillingPeriodStart
- BillingPeriodEnd
- ChargePeriodStart
- ChargePeriodEnd

### 8. Metadata Resolution

**ServiceName**

- 163 records populated.
- 100% completeness.
- Extracted from nested AWS `product_name` metadata.

**ServiceCategory**

- 135 records populated.
- 28 records unresolved.
- Available values retained from `product_product_family`.

**PublisherName**

- No publisher/vendor source field identified.
- All 163 records remain NULL.
- No assumed publisher values inserted.

### 9. Outstanding Issues

| Issue ID | Field | Affected Records | Status |
|---|---|---:|---|
| FOCUS-001 | PublisherName | 163 | UNRESOLVED |
| FOCUS-002 | ServiceCategory | 28 | PARTIALLY_RESOLVED |
| FOCUS-003 | EffectiveCost | 163 | REVIEW_REQUIRED |

### 10. Conclusion

The AWS transformation successfully preserves all 163 source records.

BilledCost reconciliation, charge category validation, date validation
and category-specific quantity checks passed.

ServiceName extraction achieved 100% completeness.

PublisherName and some ServiceCategory values remain unresolved.
EffectiveCost semantic interpretation also requires further review.

Therefore, the current output should be described as a
**FOCUS-oriented AWS transformation with outstanding validation issues**,
not as fully FOCUS 1.0 compliant.

### 11. Generated Reports

- `aws_focus_final_validation_report.csv`
- `aws_focus_final_mandatory_field_validation.csv`
- `aws_focus_final_category_summary.csv`
- `aws_focus_final_date_validation.csv`
- `aws_focus_final_effective_cost_review.csv`
- `aws_focus_final_validation_status_summary.csv`
- `aws_focus_final_issue_register.csv`
