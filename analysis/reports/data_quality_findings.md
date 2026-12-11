# FinOpsFlow – Data Quality Assessment Findings

## 1. Overview

The objective of this assessment was to evaluate the quality, completeness, consistency, and reliability of the datasets collected for the FinOpsFlow – Cloud Cost Intelligence & Unit Economics Engine.

A total of **8 datasets** were assessed using Python and Pandas.

The assessment covered:
- Missing value analysis
- Dataset completeness
- Duplicate record investigation
- Data type validation
- Date and billing period validation
- Negative cost identification
- Potential data consistency issues

---

## 2. Dataset Completeness Analysis

The missing value assessment identified significant differences in completeness across the datasets.

| Dataset | Total Rows | Columns | Completeness |
|---|---:|---:|---:|
| Azure FOCUS | 135,272 | 96 | 72.31% |
| Azure Actual Cost | 135,253 | 55 | 77.15% |
| Azure Amortized Cost | 135,271 | 55 | 77.15% |
| FOCUS Sample | 100,000 | 44 | 79.35% |
| Cloud Usage | 66,427 | 11 | 93.62% |
| Azure Prices | 753,716 | 23 | 93.96% |
| Application Usage | 51,000 | 3 | 100% |
| Synthetic Billing | 10,950 | 8 | 100% |

### Key Findings

- Azure FOCUS has the lowest completeness percentage at 72.31%.
- Azure Actual Cost and Azure Amortized Cost both have 77.15% completeness.
- FOCUS Sample has 79.35% completeness.
- Cloud Usage and Azure Prices have relatively high completeness.
- Application Usage and Synthetic Billing contain no missing values in the assessed data.

### Completely Missing Columns

The assessment identified 24 columns containing entirely missing values.

Examples include:
- `AvailabilityZone` in Azure Actual Cost and Azure Amortized Cost.
- `InvoiceSectionId` and `ServiceInfo1` in both datasets.
- Several Azure FOCUS extension fields, including `x_CustomerId`, `x_InvoiceId`, `x_ListCostInUsd`, and `x_EffectiveCostInUsd`.
- `ChargeClass` in FOCUS Sample and Azure FOCUS.

These columns should be reviewed before feature selection or downstream analysis.

---

## 3. Duplicate Record Investigation

Duplicate analysis identified repeated records in the Application Usage dataset.

| Metric | Result |
|---|---:|
| Total Records | 51,000 |
| Unique Combinations | 42,199 |
| Repeated Records Beyond First Occurrence | 8,801 |
| Duplicate Percentage | 17.26% |

The analysis used the combination of:
- `EventDate`
- `UserID`
- `Product`

### Key Finding

Approximately 17.26% of Application Usage records are repeated based on the selected three-column combination.

These records should not be automatically deleted. Multiple events for the same user, product, and date may represent legitimate repeated activity.

Further investigation using event identifiers or additional event attributes is recommended.

**Note:** The initial duplicate scan for the other datasets was performed within individual chunks. Therefore, zero duplicates in those scans should not be interpreted as confirmation that no duplicates exist across the complete datasets.

---

## 4. Data Type Validation

Data types were inspected using samples of up to 10,000 records from each dataset.

A total of 295 columns were inspected.

### Key Findings

- Most numerical cost and usage fields were interpreted as numeric data types.
- Application Usage contains `EventDate` as an object/string field.
- Date parsing checks successfully interpreted the inspected date fields.
- Some automatically flagged columns were categorical or descriptive fields rather than numerical fields.

The initial keyword-based type screening was intentionally broad. Therefore, flagged columns require manual review before being classified as actual data type errors.

### Recommendation

- Convert date fields into appropriate datetime formats during preprocessing.
- Ensure cost, price, quantity, and usage measurements use appropriate numeric types.
- Preserve categorical fields as strings or categorical data types.
- Validate identifiers separately instead of treating them as numerical measurements.

---

## 5. Date Validation

Date validation was performed on samples of up to 10,000 records per dataset.

### Key Findings

- The inspected date and time fields were successfully parsed.
- No invalid date values were identified in the inspected samples.
- Azure FOCUS service period extension fields were entirely missing, which is a completeness issue rather than an invalid-date issue.

### Recommendation

Convert validated date fields into Pandas datetime objects before performing time-based analysis, billing period comparisons, or trend calculations.

---

## 6. Billing Period Validation

Billing period validation compared the start and end dates in the billing datasets.

| Dataset | Records Checked | Invalid Billing Periods |
|---|---:|---:|
| FOCUS Sample | 10,000 | 0 |
| Azure Actual Cost | 10,000 | 0 |
| Azure Amortized Cost | 10,000 | 0 |
| Azure FOCUS | 10,000 | 0 |

### Key Finding

No records with a billing period start date later than the billing period end date were identified in the inspected samples.

**Limitation:** This validation covered billing periods only, not every charge period or service period field.

---

## 7. Negative Cost Analysis

Negative cost values were identified in the inspected billing samples.

| Dataset | Cost Column | Negative Records in Sample |
|---|---|---:|
| Azure Actual Cost | CostInBillingCurrency | 2,985 |
| Azure FOCUS | ContractedCost | 2,971 |
| Azure FOCUS | BilledCost | 2,971 |
| Azure FOCUS | EffectiveCost | 2,971 |
| Azure FOCUS | ListCost | 2,971 |
| FOCUS Sample | BilledCost | 25 |

### Key Findings

- Azure Actual Cost contains 2,985 negative values in the first 10,000 inspected records.
- Azure FOCUS contains 2,971 negative values in each of the four listed cost fields.
- FOCUS Sample contains 25 negative BilledCost values in its inspected sample.
- The minimum observed value in Azure Actual Cost and Azure FOCUS cost fields was -34.296.

Negative costs may represent credits, refunds, adjustments, reversals, or other billing corrections.

Their exact meaning cannot be established from the negative values alone.

### Recommendation

- Investigate negative cost records using billing and resource metadata.
- Compare actual and amortized cost records where appropriate.
- Preserve negative values during initial preprocessing.
- Do not replace negative values with zero or remove them without confirming their business meaning.

**Limitation:** Negative cost screening was based on the first 10,000 records per dataset. The results are sample findings, not full-dataset counts.

---

## 8. Key Data Quality Issues

| Issue | Affected Dataset(s) | Priority |
|---|---|---|
| High missing value percentage | Azure FOCUS | High |
| Missing billing and resource metadata | Azure Actual Cost, Azure Amortized Cost | Medium |
| Entirely missing extension columns | Azure FOCUS | Medium |
| Repeated user-date-product combinations | Application Usage | High |
| Negative cost records requiring investigation | Azure Actual Cost, Azure FOCUS, FOCUS Sample | High |
| Date fields stored as object/string | Application Usage | Medium |
| Potential data type screening false positives | Multiple datasets | Medium |

Priority indicates the recommended order of investigation, not a confirmed severity classification.

---

## 9. Preprocessing Recommendations

Based on the assessment, the following actions are recommended before further analysis:

1. **Missing Values**
   - Identify mandatory fields for each analysis.
   - Remove entirely empty columns only when they are not required.
   - Apply suitable missing-value strategies based on field meaning.

2. **Duplicate Records**
   - Investigate repeated Application Usage combinations.
   - Use unique event identifiers where available.
   - Avoid deleting potentially legitimate repeated events.

3. **Data Types**
   - Convert date fields into datetime formats.
   - Validate numeric cost and usage fields.
   - Keep identifiers and categorical attributes in appropriate formats.

4. **Negative Costs**
   - Investigate negative billing records.
   - Preserve legitimate credits and adjustments.
   - Avoid modifying cost values without business validation.

5. **Consistency**
   - Standardize categorical values and whitespace.
   - Validate billing and charge period relationships.
   - Apply consistent field naming and data formats.

---

## 10. Conclusion

The Day 3 Data Quality Assessment established an initial understanding of the reliability and limitations of the eight datasets selected for FinOpsFlow.

The assessment highlighted missing metadata in Azure billing datasets, repeated combinations in Application Usage, and negative cost records requiring further investigation.

Most inspected date fields and billing period relationships passed the initial validation checks.

The findings provide a foundation for the next stages of data preprocessing, exploratory data analysis, and cloud cost intelligence.

The identified issues should be addressed selectively, while preserving meaningful billing adjustments and legitimate repeated usage events.