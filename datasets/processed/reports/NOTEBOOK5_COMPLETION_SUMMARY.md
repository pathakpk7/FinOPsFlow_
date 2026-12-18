
# Notebook 5: Data Cleaning and FOCUS Standardization

## 1. Notebook Information

| Attribute | Details |
|---|---|
| Notebook | `05_data_cleaning.ipynb` |
| Project | FinOpsFlow |
| Workstream | AWS CUR Data Cleaning and FOCUS Transformation |
| Source Records | 163 |
| Transformed Records | 163 |
| FOCUS Output Columns | 45 |
| Completion Date | 2026-12-17 |

## 2. Work Completed

1. Initial dataset inspection and schema assessment.
2. Data quality and missing-value analysis.
3. Duplicate record investigation.
4. AWS CUR source-field assessment.
5. AWS-to-FOCUS mapping inventory.
6. Charge category investigation and mapping.
7. Product metadata extraction.
8. ServiceName transformation and fallback investigation.
9. Pricing-unit and quantity investigation.
10. Final quantity and pricing mapping register.
11. Remaining source-field prioritization.
12. AWS source-field mapping decisions.
13. Unified AWS FOCUS transformation.
14. FOCUS validation and issue investigation.
15. Final validation documentation and output audit.

## 3. Transformation Deliverables

| Output | Description |
|---|---|
| `aws_focus_transformed.parquet` | Final transformed dataset |
| `aws_focus_transformed.csv` | CSV representation |
| `aws_focus_transformation_audit.csv` | Transformation audit |
| `aws_focus_unresolved_fields.csv` | Unresolved field inventory |
| `aws_focus_final_validation_report.csv` | Final validation results |
| `aws_focus_final_mandatory_field_validation.csv` | Mandatory-field validation |
| `aws_focus_final_issue_register.csv` | Outstanding issue register |
| `aws_focus_final_validation_findings.md` | Final validation documentation |

## 4. Final Validation Results

| Validation Status | Number of Checks |
|---|---:|
| PASS | 27 |
| FAIL | 3 |
| REVIEW | 1 |
| Total | 31 |

### Mandatory Field Completeness

| Field | Populated | Missing | Completeness | Status |
|---|---:|---:|---:|---|
| BilledCost | 163 | 0 | 100.0% | PASS |
| BillingAccountId | 163 | 0 | 100.0% | PASS |
| BillingCurrency | 163 | 0 | 100.0% | PASS |
| BillingPeriodEnd | 163 | 0 | 100.0% | PASS |
| BillingPeriodStart | 163 | 0 | 100.0% | PASS |
| ChargeCategory | 163 | 0 | 100.0% | PASS |
| ChargePeriodEnd | 163 | 0 | 100.0% | PASS |
| ChargePeriodStart | 163 | 0 | 100.0% | PASS |
| EffectiveCost | 163 | 0 | 100.0% | PASS |
| InvoiceIssuerName | 163 | 0 | 100.0% | PASS |
| ProviderName | 163 | 0 | 100.0% | PASS |
| PublisherName | 0 | 163 | 0.0% | FAIL |
| ServiceCategory | 135 | 28 | 82.82% | FAIL |
| ServiceName | 163 | 0 | 100.0% | PASS |

## 5. Financial and Quantity Validation

- BilledCost source reconciliation: PASS.
- Negative credit values preserved.
- ChargeCategory validation: PASS.
- Usage, Credit and Tax quantity rules: PASS.
- Billing and charge-period date validation: PASS.
- EffectiveCost numerical comparison: PASS.
- EffectiveCost semantic review: OPEN.

## 6. Outstanding Issues

| Issue | Field | Affected Records | Status |
|---|---|---:|---|
| FOCUS-001 | PublisherName | 163 | UNRESOLVED |
| FOCUS-002 | ServiceCategory | 28 | PARTIALLY_RESOLVED |
| FOCUS-003 | EffectiveCost | 163 | REVIEW_REQUIRED |

## 7. Output Audit

- Expected report files: 21
- Existing report files: 21
- Missing report files: 0
- Source/output record counts: 163 / 163
- Record-count consistency: PASS

## 8. Conclusion

Notebook 5 successfully produced a unified AWS billing transformation
with 163 records and 45 output columns.

The principal transformation, reconciliation, quantity and date
validation activities have been completed.

Three outstanding issues remain documented:

1. PublisherName source availability.
2. Incomplete ServiceCategory metadata.
3. EffectiveCost semantic validation.

The resulting dataset is a FOCUS-oriented transformation and must
not be represented as fully FOCUS 1.0 compliant until these issues
are resolved or appropriately assessed.

## 9. GitHub Commit Preparation

1. Review the modified notebook.
2. Review generated report files.
3. Exclude raw billing datasets and sensitive files.
4. Confirm the current branch is `member-2-Prasoon`.
5. Commit the notebook and approved reports.
6. Push the branch to the remote repository.
