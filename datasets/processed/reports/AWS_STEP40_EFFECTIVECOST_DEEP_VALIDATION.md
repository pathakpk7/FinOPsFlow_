
# AWS EffectiveCost Deep Semantic Validation

## Dataset
- AWS source records: 163
- AWS FOCUS records: 163

## Candidate Field Comparison

                                Source_Field  Source_Non_Null  Comparable_Records  Matching_Records  Mismatching_Records  Maximum_Absolute_Difference  Source_Total  EffectiveCost_Total          Numerical_Comparison
                    line_item_unblended_cost              163                 163               163                    0                       0.0000 -2.000000e-10        -2.000000e-10                         MATCH
                      line_item_blended_cost              163                 163               163                    0                       0.0000 -2.000000e-10        -2.000000e-10                         MATCH
                  reservation_effective_cost              163                 163                73                   90                       0.0004  0.000000e+00        -2.000000e-10 MISMATCH_OR_INSUFFICIENT_DATA
reservation_amortized_upfront_cost_for_usage              163                 163                73                   90                       0.0004  0.000000e+00        -2.000000e-10 MISMATCH_OR_INSUFFICIENT_DATA
    savings_plan_savings_plan_effective_cost              163                 163                73                   90                       0.0004  0.000000e+00        -2.000000e-10 MISMATCH_OR_INSUFFICIENT_DATA

## Charge Category Validation

ChargeCategory  Record_Count  Source_Unblended_Total  BilledCost_Total  EffectiveCost_Total  Billed_Effective_Difference  BilledCost_EffectiveCost_Match
        Credit            27                -0.00118          -0.00118             -0.00118                          0.0                            True
           Tax            23                 0.00000           0.00000              0.00000                          0.0                            True
         Usage           113                 0.00118           0.00118              0.00118                          0.0                            True

## Commitment Evidence

                                Source_Field  Non_Null_Records  Non_Zero_Records  Total_Value           Evidence_Status
                  reservation_effective_cost               163                 0          0.0 NO_NON_ZERO_COST_EVIDENCE
reservation_amortized_upfront_cost_for_usage               163                 0          0.0 NO_NON_ZERO_COST_EVIDENCE
    savings_plan_savings_plan_effective_cost               163                 0          0.0 NO_NON_ZERO_COST_EVIDENCE

## Final Decision

Status: NUMERICAL_MAPPING_SUPPORTED_SEMANTIC_SCOPE_LIMITED

Numerical agreement does not independently prove FOCUS
EffectiveCost semantic compliance.

No source values were modified.
No unsupported mapping was introduced.
