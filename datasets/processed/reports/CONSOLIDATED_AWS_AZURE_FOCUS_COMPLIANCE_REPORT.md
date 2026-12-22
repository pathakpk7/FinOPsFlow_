# Consolidated AWS–Azure FOCUS Compliance Report

## 1. Cross-Cloud Structure

- AWS records: 163
- Azure records: 135,253
- AWS columns: 96
- Azure columns: 96
- Identical column names and order: True

## 2. Cost Mapping Decisions

### AWS
- BilledCost: Source-to-output reconciliation supported.
- EffectiveCost: Semantic review remains required.
- PublisherName: Unresolved because no defensible source field was identified.
- ServiceCategory: 135 of 163 records populated; 28 remain missing.

### Azure
- BilledCost: Actual CostInBillingCurrency supported.
- EffectiveCost: Amortized CostInBillingCurrency supported at aggregate level.
- Matched composite-key groups: 615.
- Source-only composite keys: 43.
- Reference-only composite keys: 44.

## 3. Compliance Audit

| Area | Provider | Finding | Status |
|---|---|---|---|
| Cross-cloud schema | AWS and Azure | Both aligned datasets use the same 96-column schema. | PASS |
| Mandatory technical fields | AWS and Azure | Previously completed cross-cloud validation passed. | PASS |
| AWS BilledCost | AWS | Source-to-output BilledCost reconciliation passed. | SUPPORTED |
| AWS EffectiveCost | AWS | UnblendedCost mapping requires further semantic evidence; value equality alone is insufficient. | REVIEW_REQUIRED |
| AWS PublisherName | AWS | PublisherName is unavailable in the inspected source fields. | UNRESOLVED |
| AWS ServiceCategory | AWS | 28 of 163 records remain without ServiceCategory; no unsupported fallback was applied. | PARTIALLY_POPULATED |
| Azure BilledCost | Azure | Actual CostInBillingCurrency reconciles with reference BilledCost across matched aggregate key groups. | SUPPORTED |
| Azure EffectiveCost | Azure | Amortized CostInBillingCurrency reconciles with reference EffectiveCost across 615 matched aggregate key groups. | SUPPORTED_AT_AGGREGATE_LEVEL |
| Azure record-level reconciliation | Azure | 43 source-only and 44 reference-only composite keys remain. | PARTIALLY_RECONCILED |

## 4. Interpretation

The AWS and Azure datasets have been technically aligned to a
common 96-column schema.

Technical validation and cost reconciliation provide evidence
for the completed transformations. However, these results do
not establish complete semantic compliance for every FOCUS field.

AWS EffectiveCost and metadata gaps remain open.
Azure EffectiveCost is supported at aggregate reconciliation
level, not complete record-level equivalence.

## 5. Final Status

CROSS_CLOUD_TECHNICAL_STANDARDIZATION_COMPLETED

FULL_FOCUS_SEMANTIC_COMPLIANCE_NOT_YET_ESTABLISHED

No source datasets or transformation outputs were modified.