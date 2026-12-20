# Azure EffectiveCost Semantic Review

## Dataset Overview

- Azure Actual source records: 135253
- Azure Amortized source records: 135271
- Azure Actual FOCUS records: 135253
- Azure Amortized FOCUS records: 135271

## Current Mapping

`CostInBillingCurrency` -> `EffectiveCost`

## Evidence Generated

- Actual and Amortized source cost statistics
- EffectiveCost comparison against source cost candidates
- Actual versus Amortized billing view comparison
- Azure FOCUS 1.0 reference inspection, where available

## Review Limitation

The Actual and Amortized datasets represent separate billing views.
Numerical equality does not independently establish semantic equivalence
with FOCUS 1.0 EffectiveCost.

## Preliminary Status

EVIDENCE_GENERATED_REQUIRES_REVIEW

The final mapping decision will be made after reviewing the evidence.

No source billing values were modified.