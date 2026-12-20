
# Synthetic AWS EC2 and Azure VM FOCUS Normalization Audit

## 1. Objective

Demonstrate the transformation of synthetic AWS EC2 and Azure VM
billing records into a common FOCUS-oriented schema.

## 2. Dataset Overview

| Metric | AWS EC2 | Azure VM |
|---|---:|---:|
| Records | 5,000,000 | 5,000,000 |
| Transformed columns | 22 | 24 |
| EffectiveCost | $7,084,261.06 | $9,382,398.81 |

Combined records: **10,000,000**

Unified columns: **24**

## 3. Source-to-FOCUS Mapping

See `synthetic_aws_azure_focus_mapping_comparison.csv`.

## 4. Schema Comparison

See `synthetic_aws_azure_focus_schema_comparison.csv`.

Both datasets are represented using the same unified schema
in the combined output.

## 5. Sample Records

See `synthetic_aws_azure_focus_sample_records.csv`.

## 6. Cost Reconciliation

| Provider | EffectiveCost |
|---|---:|
| AWS EC2 | $7,084,261.06 |
| Azure VM | $9,382,398.81 |
| Combined | $16,466,659.87 |

## 7. Validation Results

| Check | Result |
|---|---|
| AWS record count | PASS |
| Azure record count | PASS |
| Combined record count | PASS |
| Unified column count | PASS |
| Cost aggregation | PASS |

## 8. Limitations

- All records are synthetically generated.
- Provider and publisher metadata include synthetic assumptions.
- EffectiveCost equals BilledCost under the generated usage-only assumptions.
- This exercise demonstrates structural normalization and illustrative
  cost mapping, not actual cloud invoice compliance.
- The real AWS CUR sample inspected separately did not contain EC2 records.

## 9. Conclusion

The synthetic AWS EC2 and Azure VM datasets were transformed into
a common 24-column FOCUS-oriented structure.

The combined dataset contains 10 million records and is prepared
for downstream ClickHouse performance benchmarking.

**Audit classification: SYNTHETIC NORMALIZATION DEMONSTRATION**
