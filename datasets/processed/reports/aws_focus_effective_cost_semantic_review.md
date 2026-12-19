# EffectiveCost Semantic Review

## 1. Dataset Overview

- AWS source records: 163
- FOCUS output records: 163
- EffectiveCost populated records: 163

## 2. Current Mapping

`line_item_unblended_cost` → `EffectiveCost`

- Value-level consistency: **True**

## 3. Cost Candidate Analysis

                                Source_Field  Available  Non_Null_Records  Matching_Records  Mismatching_Records  Source_Total                     Assessment
                    line_item_unblended_cost       True               163               163                    0 -2.000000e-10                    VALUE_MATCH
                      line_item_blended_cost       True               163               163                    0 -2.000000e-10                    VALUE_MATCH
                line_item_net_unblended_cost       True                 0                 0                    0  0.000000e+00 VALUE_DIFFERENCE_OR_INCOMPLETE
                  reservation_effective_cost       True               163                73                   90  0.000000e+00 VALUE_DIFFERENCE_OR_INCOMPLETE
reservation_amortized_upfront_cost_for_usage       True               163                73                   90  0.000000e+00 VALUE_DIFFERENCE_OR_INCOMPLETE
    savings_plan_savings_plan_effective_cost       True               163                73                   90  0.000000e+00 VALUE_DIFFERENCE_OR_INCOMPLETE

## 4. Charge Category Analysis

ChargeCategory  Record_Count  EffectiveCost_Non_Null  Source_UnblendedCost_Total  EffectiveCost_Total  Matching_Records  Mismatching_Records  Negative_EffectiveCost_Records
           Tax            23                      23                     0.00000              0.00000                23                    0                               0
         Usage           113                     113                     0.00118              0.00118               113                    0                               0
        Credit            27                      27                    -0.00118             -0.00118                27                    0                              27

## 5. Amortization Field Analysis

                                Source_Field  Non_Null_Records  Non_Zero_Records  Unique_Values  Total
                  reservation_effective_cost               163                 0              1    0.0
reservation_amortized_upfront_cost_for_usage               163                 0              1    0.0
    savings_plan_savings_plan_effective_cost               163                 0              1    0.0
              savings_plan_savings_plan_rate               163                 0              1    0.0

## 6. Review Conclusion

The current EffectiveCost mapping has been checked for
value-level consistency against the AWS source field.

Value equality alone does not establish semantic compliance
with the FOCUS specification.

**Status: PROJECT_MAPPING_APPLIED_SEMANTIC_REVIEW_REQUIRED**

Further semantic confirmation is required before declaring
the EffectiveCost mapping fully validated.

No source billing values were modified.