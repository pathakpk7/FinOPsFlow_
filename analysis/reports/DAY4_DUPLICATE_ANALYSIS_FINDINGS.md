
# Day 4 – Duplicate Analysis Findings

## 1. Objective

Identify exact duplicate records across all available datasets
and evaluate duplication before data cleaning.

## 2. Overall Results

| Metric | Result |
|---|---:|
| Datasets analyzed | 18 |
| Total records | 7,023,044 |
| Exact duplicate records | 8,801 |
| Estimated unique records | 7,014,243 |
| Overall duplicate rate | 0.13% |

## 3. Dataset-Level Findings

| Dataset | Total_Rows | Duplicate_Rows | Unique_Rows_Estimated | Duplicate_Percentage | Chunks_Processed | Processing_Time_Seconds |
| --- | --- | --- | --- | --- | --- | --- |
| application_usage_events.csv | 51000 | 8801 | 42199 | 17.26 | 1 | 0.3 |
| EA-Cost-Actual.csv | 135253 | 0 | 135253 | 0.0 | 2 | 4.26 |
| EA-Cost-Amortized.csv | 135271 | 0 | 135271 | 0.0 | 2 | 4.09 |
| EA-Cost-FOCUS_1.0-preview.csv | 135272 | 0 | 135272 | 0.0 | 2 | 5.74 |
| EA-Cost-FOCUS_1.0.csv | 135272 | 0 | 135272 | 0.0 | 2 | 6.23 |
| EA-Prices.csv | 753716 | 0 | 753716 | 0.0 | 8 | 15.96 |
| EA-Reservations-Details.csv | 300 | 0 | 300 | 0.0 | 1 | 0.11 |
| EA-Reservations-Recommendations.csv | 23 | 0 | 23 | 0.0 | 1 | 0.02 |
| EA-Reservations-Transactions.csv | 1 | 0 | 1 | 0.0 | 1 | 0.03 |
| MCA-Reservations-Details.csv | 173 | 0 | 173 | 0.0 | 1 | 0.01 |
| MCA-Reservations-Recommendations.csv | 23 | 0 | 23 | 0.0 | 1 | 0.01 |
| MCA-Reservations-Transactions.csv | 4 | 0 | 4 | 0.0 | 1 | 0.02 |
| cloud_cost_usage.csv | 66427 | 0 | 66427 | 0.0 | 1 | 0.29 |
| synthetic_billing.csv | 10950 | 0 | 10950 | 0.0 | 1 | 0.1 |
| focus_data_table.csv.gz | 5488359 | 0 | 5488359 | 0.0 | 55 | 276.79 |
| focus_sample.csv | 1000 | 0 | 1000 | 0.0 | 1 | 0.39 |
| focus_sample_10000.csv | 10000 | 0 | 10000 | 0.0 | 1 | 0.11 |
| focus_sample_100000.csv.gz | 100000 | 0 | 100000 | 0.0 | 1 | 1.42 |


## 4. Key Observations

- Application Usage Events contains 8,801 exact duplicate records.
- Application Usage Events has a duplicate rate of 17.26%.
- The remaining 17 datasets have no detected exact full-row duplicates.
- The FOCUS dataset contains 5,488,359 records with no detected
  exact full-row duplicates.
- Azure cost datasets require separate business-key analysis.

## 5. Application Usage Reconciliation

| Metric | Result |
|---|---:|
| Total records | 51,000 |
| Exact duplicate records | 8,801 |
| Composite-key repeated records | 8,801 |
| Unique composite combinations | 42,199 |

Repeated records should be investigated before removal because
they may represent repeated application usage events.

## 6. Important Considerations

- Exact full-row duplicates and business-key duplicates are different.
- Repeated resource IDs may represent legitimate cost records.
- Credits, refunds, and adjustments should not be removed blindly.
- Duplicate removal should only happen after business validation.

## 7. Deliverables

- global_duplicate_analysis.csv
- global_duplicate_samples.csv
- DAY4_DUPLICATE_ANALYSIS_FINDINGS.md

## 8. Conclusion

The global duplicate analysis covered 7,023,044 records
across 18 datasets.

A total of 8,801 exact duplicate records were
identified, representing 0.13% of all records.

Application Usage Events is the only dataset with detected
exact full-row duplicates.

Further business-key validation is recommended before deletion.

---
Generated on: 2026-12-13 21:14:42
