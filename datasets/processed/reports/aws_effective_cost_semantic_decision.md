# AWS EffectiveCost Semantic Review

## Dataset Overview

- AWS source records: 163
- AWS FOCUS records: 163
- EffectiveCost missing records: 0

## Current Mapping

`line_item_unblended_cost` -> `EffectiveCost`

## Evidence Generated

- Candidate source-field comparison
- Reservation and Savings Plan cost-field inspection
- AWS line-item type distribution
- ChargeCategory-wise cost comparison

## Review Limitation

Value equality does not independently establish semantic
equivalence with FOCUS EffectiveCost.

Usage, purchase, tax and commitment-related charges must
be interpreted according to FOCUS 1.0 requirements.

## Preliminary Status

EVIDENCE_GENERATED_REQUIRES_REVIEW

The final mapping decision will be made after reviewing
the generated evidence reports.

No source billing values were modified.