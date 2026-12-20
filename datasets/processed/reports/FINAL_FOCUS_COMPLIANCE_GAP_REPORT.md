
# Final AWS–Azure FOCUS Compliance Gap Report

## 1. Executive Summary

This report consolidates the findings from the real AWS and Azure
FOCUS standardization workstreams.

Technical transformations and structural validation were completed.
However, certain semantic and metadata compliance gaps remain.

**Overall assessment: TECHNICAL DEVELOPMENT COMPLETED;
SEMANTIC COMPLIANCE PARTIALLY PENDING.**

## 2. AWS Compliance Findings

### BilledCost

- Source and transformed BilledCost totals reconciled.
- Status: SUPPORTED.

### EffectiveCost

- Current mapping uses line_item_unblended_cost.
- Value equality alone does not establish FOCUS EffectiveCost semantics.
- Status: REVIEW REQUIRED.

### PublisherName

- Populated records: 0 of 163.
- No defensible source fallback was identified.
- Status: UNRESOLVED.

### ServiceCategory

- Populated records: 135 of 163.
- Missing records: 28.
- Status: PARTIALLY POPULATED.

## 3. Azure Compliance Findings

### BilledCost

- Actual CostInBillingCurrency reconciled with reference BilledCost
  at aggregate level.
- Status: SUPPORTED.

### EffectiveCost

- Amortized CostInBillingCurrency reconciled with reference
  EffectiveCost across 615 matched composite-key groups.
- Status: SUPPORTED AT AGGREGATE LEVEL.
- This does not establish complete record-level equivalence.

### Unmatched Records

- Source-only groups: 43.
- Reference-only groups: 44.
- Status: PARTIALLY RECONCILED.

## 4. Cross-Cloud Schema Alignment

### Real Billing Data

- AWS and Azure transformed datasets aligned to a common
  96-column schema.
- Structural alignment completed.
- Semantic compliance must be evaluated separately.

### Synthetic Billing Data

- AWS EC2: 5,000,000 records.
- Azure VM: 5,000,000 records.
- Combined: 10,000,000 records.
- Unified schema: 24 columns.
- Validation: PASS.

The synthetic dataset is an illustrative normalization and
performance-testing dataset, not actual provider billing evidence.

## 5. Consolidated Gap Register

     Provider                       Area                                                                                                            Finding                       Status                                                                            Remaining_Action
          AWS                 BilledCost                                                              Source and FOCUS cost totals reconciled successfully.                    SUPPORTED                                                             Retain reconciliation evidence.
          AWS              EffectiveCost         Current mapping uses line_item_unblended_cost. Value equality does not establish amortized-cost semantics.              REVIEW_REQUIRED              Confirm semantic mapping using applicable AWS billing and amortization fields.
          AWS              PublisherName                PublisherName is missing in all 163 real AWS records. No defensible source fallback was identified.                   UNRESOLVED                             Obtain a valid publisher source field or approved mapping rule.
          AWS            ServiceCategory                                                                  135 of 163 records populated; 28 records missing.          PARTIALLY_POPULATED      Investigate missing product-family metadata or obtain an approved classification rule.
        Azure                 BilledCost                              Actual CostInBillingCurrency reconciled with reference BilledCost at aggregate level.                    SUPPORTED                                                             Retain reconciliation evidence.
        Azure              EffectiveCost   Amortized CostInBillingCurrency reconciled with reference EffectiveCost across 615 matched composite-key groups. SUPPORTED_AT_AGGREGATE_LEVEL Preserve the aggregate-level qualification; do not claim complete record-level equivalence.
        Azure      Record Reconciliation                                        43 source-only and 44 reference-only composite-key groups remain unmatched.         PARTIALLY_RECONCILED                                                 Investigate unmatched composite-key groups.
AWS AND AZURE Real-data Schema Alignment                                          Both real transformed datasets were aligned to the same 96-column schema.         STRUCTURALLY_ALIGNED                                   Continue semantic validation of provider-specific fields.
AWS AND AZURE Synthetic Schema Alignment Synthetic AWS EC2 and Azure VM datasets were aligned into a common 24-column schema containing 10 million records.                    VALIDATED                                 Use for illustrative normalization and performance testing.

## 6. Evidence Availability

                                Evidence                                                                                                                     File  Available
              AWS final completion audit              C:\Users\patha\OneDrive\Desktop\FinOPsFlow_\datasets\processed\reports\aws_focus_final_completion_audit.csv       True
       AWS EffectiveCost semantic review       C:\Users\patha\OneDrive\Desktop\FinOPsFlow_\datasets\processed\reports\aws_focus_effective_cost_semantic_review.md       True
      AWS mandatory metadata gap summary       C:\Users\patha\OneDrive\Desktop\FinOPsFlow_\datasets\processed\reports\aws_focus_mandatory_metadata_gap_summary.md       True
 Consolidated AWS-Azure compliance audit C:\Users\patha\OneDrive\Desktop\FinOPsFlow_\datasets\processed\reports\consolidated_aws_azure_focus_compliance_audit.csv       True
Consolidated AWS-Azure compliance report C:\Users\patha\OneDrive\Desktop\FinOPsFlow_\datasets\processed\reports\CONSOLIDATED_AWS_AZURE_FOCUS_COMPLIANCE_REPORT.md       True
   Notebook 6 final workstream inventory          C:\Users\patha\OneDrive\Desktop\FinOPsFlow_\datasets\processed\reports\notebook6_final_workstream_inventory.csv       True

## 7. Required Follow-up Actions

1. Investigate AWS EffectiveCost semantics.
2. Obtain defensible AWS PublisherName source information.
3. Resolve the 28 missing AWS ServiceCategory values.
4. Investigate Azure unmatched composite-key groups.
5. Preserve the distinction between structural validation and
   semantic FOCUS compliance.
6. Keep synthetic normalization evidence separate from real
   provider billing evidence.

## 8. Final Assessment

Technical development of the AWS and Azure standardization
workstreams is completed.

The identified compliance gaps remain documented and require
additional source evidence or approved mapping decisions.

**Final status: TECHNICAL DEVELOPMENT COMPLETED;
FOCUS SEMANTIC COMPLIANCE PARTIALLY PENDING.**
