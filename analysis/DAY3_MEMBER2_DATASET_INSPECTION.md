# FinOpsFlow — Day 3 Work Report

**Organization:** INFOTACT SOLUTIONS  
**Project:** FinOpsFlow – Cloud Cost Intelligence & Unit Economics Engine  
**Workstream:** Dataset Preparation & Analysis  
**Day:** 3  
**Today's Focus:** Duplicate Analysis  
**Dataset Coverage:** 14/18 datasets (approximately 78%)

---

## 1. Work Completed Today

Today's work focused on completing the detailed duplicate analysis of two major Azure billing datasets:

1. `EA-Cost-Actual.csv`
2. `EA-Cost-Amortized.csv`

The investigation covered:

- Schema and column inspection.
- Hash-based exact duplicate screening.
- Resource-level candidate-key analysis.
- Composite candidate-key analysis.
- Repeated-key frequency distribution.
- Investigation of highly repeated resource groups.
- Numerical billing attribute validation.
- Billing cost calculation verification.
- `AdditionalInfo` JSON metadata inspection.
- `SourceEventId` extraction.
- Source-event-level quantity and cost reconciliation.
- Actual vs Amortized dataset comparison.

Large datasets were processed using chunk-based techniques to manage memory consumption.

---

## 2. EA-Cost-Actual.csv Analysis

**Total Records:** 135,253  
**Columns:** 54

### Key Findings

| Metric | Result |
|---|---:|
| Total Records | 135,253 |
| Exact Duplicate Candidates | 0 |
| Unique Resource Keys | 47,877 |
| Repeated Resource Groups | 31,678 |
| Repeated Resource Occurrences | 87,376 |
| Resource-Key Repetition Rate | 64.60% |
| Unique Composite Keys | 47,968 |
| Repeated Composite Groups | 31,726 |
| Repeated Composite Occurrences | 87,285 |
| Composite-Key Repetition Rate | 64.53% |

### Detailed Investigation

The selected repeated resource group contained:

- 288 billing records.
- 96 unique SourceEventIds.
- Three records per source event.
- Two positive and one negative quantity entry per event.
- Two positive and one negative billing cost entry per event.
- Non-zero net quantity and billing cost for every event.

All 288 selected records passed numerical billing cost validation.

---

## 3. EA-Cost-Amortized.csv Analysis

**Total Records:** 135,271  
**Columns:** 55

### Key Findings

| Metric | Result |
|---|---:|
| Total Records | 135,271 |
| Exact Duplicate Candidates | 0 |
| Unique Resource Keys | 47,895 |
| Repeated Resource Groups | 31,678 |
| Repeated Resource Occurrences | 87,376 |
| Resource-Key Repetition Rate | 64.59% |
| Unique Composite Keys | 47,986 |
| Repeated Composite Groups | 31,726 |
| Repeated Composite Occurrences | 87,285 |
| Composite-Key Repetition Rate | 64.53% |

### Detailed Investigation

The selected repeated resource group contained:

- 288 billing records.
- 96 unique SourceEventIds.
- Every source event appeared exactly three times.
- Two positive and one negative quantity entry per event.
- Two positive and one negative billing cost entry per event.
- Non-zero net quantity and billing cost for every event.

All 288 selected records passed numerical billing cost validation.

---

## 4. Actual vs Amortized Comparison

| Metric | Actual | Amortized |
|---|---:|---:|
| Total Records | 135,253 | 135,271 |
| Exact Duplicate Candidates | 0 | 0 |
| Unique Resource Keys | 47,877 | 47,895 |
| Repeated Resource Groups | 31,678 | 31,678 |
| Repeated Resource Occurrences | 87,376 | 87,376 |
| Resource Repetition Rate | 64.60% | 64.59% |
| Unique Composite Keys | 47,968 | 47,986 |
| Repeated Composite Groups | 31,726 | 31,726 |
| Repeated Composite Occurrences | 87,285 | 87,285 |
| Composite Repetition Rate | 64.53% | 64.53% |

### Comparison Observations

- Amortized contains 18 more records than Actual.
- Both datasets have zero exact duplicate candidates.
- Both datasets have identical repeated resource-group counts.
- Both datasets have identical repeated composite-group counts.
- Both selected 288-record groups exhibit the same source-event pattern.
- All investigated records passed numerical billing validation.

---

## 5. Important Technical Findings

### Exact Duplicate Screening

Neither Azure billing dataset produced exact duplicate candidates through hash-based screening.

### Repeated Candidate Keys

Both datasets contain substantial repeated resource-level and composite candidate keys.

Repeated candidate keys do not automatically indicate duplicate billing records.

### Source Event Analysis

The selected repeated resource groups revealed a consistent three-record pattern for every SourceEventId.

### Billing Cost Validation

The following calculation was validated:

`CostInBillingCurrency = Quantity × EffectivePrice`

All 288 records in each investigated group matched the calculated billing cost within the configured numerical tolerance.

### Data Preservation Recommendation

No automatic deletion or deduplication is recommended based solely on repeated resource identifiers or composite candidate keys.

Original billing records should be preserved until the underlying billing business rules are confirmed.

---

## 6. Previous Dataset Analysis

The earlier notebook sections and initial duplicate analysis were also completed.

### Small and Primary Datasets

| Metric | Result |
|---|---:|
| Datasets Analysed | 12 |
| Total Records | 239,901 |
| Exact Duplicate Occurrences | 8,801 |
| Overall Duplicate Occurrence Rate | 3.67% |

The exact duplicate occurrences were identified in `application_usage_events.csv`.

The other 11 datasets had no exact duplicate rows in the initial screening.

---

## 7. Output Generated

The following comparison output was exported:

`ea_actual_amortized_duplicate_comparison.csv`

It contains consolidated duplicate-analysis metrics for both Azure billing datasets.

Intermediate analysis results were also retained in the notebook, including:

- Resource-key summaries.
- Composite-key summaries.
- Frequency distributions.
- Repeated-group investigation results.
- Source-event reconciliation results.
- Numerical billing validation results.
- Actual vs Amortized comparison tables.

---

## 8. Overall Dataset Progress

The project dataset inventory contains 18 datasets.

| Dataset | Status |
|---|---|
| 12 Small and Primary Datasets | Completed |
| EA-Cost-Actual.csv | Completed |
| EA-Cost-Amortized.csv | Completed |
| EA-Cost-FOCUS_1.0-preview.csv | Pending |
| EA-Cost-FOCUS_1.0.csv | Pending |
| EA-Prices.csv | Pending |
| focus_data_table.csv.gz | Pending |

**Current Dataset Coverage: 14/18 (approximately 78%).**

---

## 9. Remaining Tasks

The following four datasets are pending duplicate analysis:

1. `EA-Cost-FOCUS_1.0-preview.csv`
2. `EA-Cost-FOCUS_1.0.csv`
3. `EA-Prices.csv`
4. `focus_data_table.csv.gz`

After completing these datasets, the remaining work will include:

- Cross-dataset duplicate investigation.
- Consolidated duplicate-analysis summary.
- Final visualizations.
- Data quality findings and recommendations.
- Final notebook documentation and reporting.

---

## 10. Day 3 Summary

Day 3 successfully completed the detailed duplicate investigation of the Azure Actual and Amortized billing datasets.

The analysis identified zero exact duplicate candidates in both datasets while revealing substantial repeated-key patterns.

Detailed investigation of selected repeated resource groups established consistent source-event patterns, and all selected records passed numerical billing validation.

**Next Session:** Begin duplicate analysis of `EA-Cost-FOCUS_1.0-preview.csv` (Section 10.20).

---

**Project:** FinOpsFlow  
**Organization:** INFOTACT SOLUTIONS  
**Workstream:** Dataset Preparation & Analysis  
**Day:** 3  
**Status:** In Progress