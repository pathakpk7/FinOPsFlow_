
# DAU-Based Unit Economics Audit

## 1. Analysis Overview

| Attribute | Value |
|---|---|
| Project | FinOPsFlow |
| Analysis | DAU-Based Unit Economics |
| Status | Completed |
| Analysis Period | December 10–31, 2025 |
| Analysis Duration | 22 days |
| Application Dataset | application_usage_events.csv |
| Billing Dataset | synthetic_billing.csv |

## 2. Application Usage Data Quality

The application usage dataset was inspected and cleaned
using full-row duplicate detection.

All three dataset columns were used for duplicate detection:
`EventDate`, `UserID`, and `Product`.

| Metric | Result |
|---|---:|
| Original Records | 51,000 |
| Exact Duplicate Rows Removed | 8,801 |
| Cleaned Records | 42,199 |
| Unique Users | 2,997 |
| Records Removed Due to Missing Date/UserID | 0 |

**Duplicate verification:** The independently verified
duplicate count is 8,801. The source dataset contains only
three columns, so full-row duplicate detection is equivalent
to checking the complete three-column composite key.

## 3. Daily Active Users

DAU is calculated using:

`COUNT(DISTINCT UserID) GROUP BY EventDate`

A user using multiple products on the same date is counted
only once for that date.

| Metric | Result |
|---|---:|
| Total Active User-Days | 4,841 |
| Average DAU | 220.05 |
| Minimum DAU | 132 |
| Maximum DAU | 260 |
| Days With Active Users | 22 |
| Days Without Active Users | 0 |

## 4. Billing Analysis

| Metric | Result |
|---|---:|
| Billing Records | 660 |
| Total Billing Cost | 21,369.21 |
| Days With Billing Records | 22 |
| Days Without Billing Records | 0 |

### Currency and Cost Unit Clarification

The source `synthetic_billing.csv` dataset does not specify
the currency or unit of its `cost` field.

Therefore:

- Currency: Not specified.
- Cost unit: Unspecified source cost units.
- No USD, INR, or other monetary currency is assumed.

All reported cost-per-active-user values must be interpreted
as source cost units, not confirmed monetary amounts.

## 5. DAU-Based Unit Economics

Primary formula:

`Cost per Active User = Daily Shared Billing Cost / Daily Active Users`

Weighted overall formula:

`Total Billing Cost / Total Active User-Days`

| Metric | Result |
|---|---:|
| Total Billing Cost | 21,369.21 source cost units |
| Total Active User-Days | 4,841 |
| Weighted Cost per Active User | 4.4142 source cost units |
| Average Daily Cost per Active User | 4.6202 source cost units |

The weighted metric uses total billing cost divided by
total active user-days. It is not the simple average of
daily cost-per-active-user ratios.

### Cost Allocation Method

Daily shared billing costs are divided by the corresponding
daily active users.

This provides an allocation-based unit economics estimate.
It does not represent individual user-level cloud consumption
or actual customer-level cost attribution.

## 6. Validation Results

| Validation | Result |
|---|---|
| DAU/Billing Date Alignment | Passed |
| Missing DAU Values | 0 |
| Missing Billing Costs | 0 |
| Zero-DAU Days | 0 |
| Negative Cost Days | 0 |
| Missing Billing Days | 0 |
| Duplicate Verification | Passed |
| Cost Unit Documentation | Passed |
| Overall Validation | Passed |

Billing coverage:

`22/22 days`

## 7. Exported Datasets

- `datasets/processed/cleaned/application_usage_events_cleaned.parquet`
- `datasets/processed/aggregated/dau_daily.parquet`
- `datasets/processed/aggregated/dau_unit_economics_daily.parquet`

The daily unit economics Parquet also contains:

- `currency`
- `cost_unit`
- `cost_unit_note`

## 8. Visualizations

1. `daily_dau_trend.png`
2. `daily_cost_per_active_user.png`
3. `billing_cost_vs_dau.png`
4. `daily_billing_cost_distribution.png`

## 9. Limitations

1. Analysis is limited to 22 overlapping days.
2. Synthetic billing data is used.
3. The source dataset does not specify the currency or unit of the cost field.
4. Cost-per-active-user values are expressed in unspecified source cost units.
5. Shared billing costs are allocated across active users rather than attributed to individual users.
6. The results should not be interpreted as annual unit economics.
7. The analysis does not establish individual customer-level cloud consumption.

## 10. Conclusion

The DAU-based unit economics pipeline successfully integrates
application usage telemetry with daily synthetic billing data.

The analysis identified 8,801 exact duplicate
application usage records and retained 42,199 cleaned records.

Daily distinct active users and cost per active user were calculated
for all 22 overlapping dates.

The analysis produced a weighted cost per active user of
4.4142 unspecified source cost units.

Date alignment, billing coverage, data completeness, duplicate
verification, and cost-unit documentation validations passed.

The resulting Parquet datasets, visualizations, JSON audit,
and Markdown findings report provide reproducible outputs
for further FinOps analysis.

---

**Audit Status: COMPLETED**

**Cost Currency: Not Specified by Source Dataset**
