# Synthetic 10 Million FOCUS Dataset Validation

## Dataset Overview

- Total records: 10,000,000
- Unified columns: 24
- AWS records: 5,000,000
- Azure records: 5,000,000

## EffectiveCost by Provider

```
           Provider  Source_EffectiveCost  Aligned_EffectiveCost  Difference Status
Amazon Web Services          7.084261e+06           7.084261e+06         0.0   PASS
    Microsoft Azure          9.382399e+06           9.382399e+06         0.0   PASS
```

## Monthly EffectiveCost Summary

```
BillingMonth  TotalEffectiveCost
     2026-12         16466659.87
```

## Validation Results

```
                              Validation     Result  Expected Status
                      Total record count 10000000.0  10000000   PASS
                    Unified column count       24.0        24   PASS
                        AWS record count  5000000.0   5000000   PASS
                      Azure record count  5000000.0   5000000   PASS
        Missing values: BillingAccountId        0.0         0   PASS
         Missing values: BillingCurrency        0.0         0   PASS
              Missing values: BilledCost        0.0         0   PASS
           Missing values: EffectiveCost        0.0         0   PASS
            Missing values: ProviderName        0.0         0   PASS
             Missing values: ServiceName        0.0         0   PASS
          Missing values: ChargeCategory        0.0         0   PASS
         Missing values: SyntheticRecord        0.0         0   PASS
Cost reconciliation: Amazon Web Services        0.0         0   PASS
    Cost reconciliation: Microsoft Azure        0.0         0   PASS
```

## Final Status

**PASS**

Synthetic dataset prepared for ClickHouse performance benchmarking.

All values represent illustrative synthetic billing data, not actual cloud-provider invoices.
