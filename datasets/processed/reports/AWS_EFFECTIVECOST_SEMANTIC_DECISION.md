
# AWS EffectiveCost Semantic Decision

## Dataset

- AWS source records: 163
- AWS FOCUS records: 163
- Record count consistency: PASS

## Current Mapping

- AWS source field: `line_item_unblended_cost`
- FOCUS target field: `EffectiveCost`
- Decision: **REVIEW_REQUIRED_NOT_FULLY_VALIDATED**

## ChargeCategory Review

- **Credit**: 27 records; 27 matching; 0 mismatching; 0 missing EffectiveCost.
- **Tax**: 23 records; 23 matching; 0 mismatching; 0 missing EffectiveCost.
- **Usage**: 113 records; 113 matching; 0 mismatching; 0 missing EffectiveCost.

## Commitment Field Review

- `reservation_effective_cost`: Available=True; Non-zero records=0; Decision=NO_NON_ZERO_EVIDENCE.
- `reservation_amortized_upfront_cost_for_usage`: Available=True; Non-zero records=0; Decision=NO_NON_ZERO_EVIDENCE.
- `savings_plan_savings_plan_effective_cost`: Available=True; Non-zero records=0; Decision=NO_NON_ZERO_EVIDENCE.

## Final Interpretation

The current mapping from line_item_unblended_cost to EffectiveCost produces matching values in the available sample. However, numerical equality alone does not establish FOCUS EffectiveCost semantics. Commitment-cost fields contain no non-zero evidence. Usage discount and amortization treatment and Tax related-charge treatment remain unverified.

## Conclusion

The current mapping remains a candidate mapping for the
available AWS dataset. Full FOCUS semantic compliance
has not been established.

No unsupported fallback mapping was introduced.
No source billing data was modified.
