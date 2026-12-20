# Azure EffectiveCost Final Semantic Decision

## Reconciliation Evidence

- Matched composite-key groups: 615
- Actual source total: 30578.868118779894
- Reference BilledCost total: 30578.868118779894
- Actual reconciliation difference: 1.467916229108e-14
- Amortized source total: 31164.839227486118
- Reference EffectiveCost total: 31164.839227486118
- Amortized reconciliation difference: 1.203969243095e-14

## Final Mapping Decisions

| FOCUS Field | Azure Source Field | Decision |
|---|---|---|
| BilledCost | Actual.CostInBillingCurrency | SUPPORTED |
| EffectiveCost | Amortized.CostInBillingCurrency | SUPPORTED_AT_AGGREGATE_LEVEL |

## Interpretation

Actual Cost reconciles with the FOCUS reference BilledCost
at aggregate composite-key level.

Amortized Cost reconciles with the FOCUS reference EffectiveCost
at aggregate composite-key level.

## Limitations

- Duplicate composite keys exist.
- First-record matching is not reliable for these datasets.
- Some source and reference keys remain unmatched.
- Aggregate reconciliation does not prove every individual
  billing record has been matched.
- The final decision is based on the available source data
  and reference reconciliation evidence.

## Final Status

AZURE_COST_MAPPING_SUPPORTED_AT_AGGREGATE_LEVEL

No source data or existing transformation outputs were modified.