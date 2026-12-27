
# DAU-Based Unit Economics Audit

## 1. Analysis Overview

| Attribute | Value |
|---|---|
| Project | FinOPsFlow |
| Analysis | DAU-Based Unit Economics |
| Status | Completed |
| Analysis Period | December 10–31, 2025 |
| Analysis Duration | 22 days |
| DAU Source | application_usage_dau_daily.parquet |
| Billing Source | synthetic_billing.csv |

## 2. Application Usage and DAU Source

The analysis consumes the validated upstream DAU Parquet dataset.

| Metric | Result |
|---|---:|
| Upstream DAU Records | 365 |
| Source Start Date | 2025-01-01 |
| Source End Date | 2025-12-31 |
| Source Columns | EventDate, DAU |
| Upstream DAU Validation | Passed |

Application telemetry cleaning, duplicate handling, and daily DAU
aggregation are responsibilities of the upstream ingestion pipeline.
This notebook does not repeat those operations or claim duplicate
removal locally.

## 3. Daily Active Users

| Metric | Result |
|---|---:|
| Analysis Days | 22 |
| Total Active User-Days | 4,841 |
| Average DAU | 220.05 |
| Minimum DAU | 132 |
| Maximum DAU | 260 |
| Days With Active Users | 22 |
| Days Without Active Users | 0 |

## 4. Billing Analysis

| Metric | Result |
|---|---:|
| Original Billing Records | 10,950 |
| Overlap Billing Records | 660 |
| Total Billing Cost | 21,369.21 |
| Days With Billing Records | 22 |
| Days Without Billing Records | 0 |

### Currency and Cost Unit Clarification

The source `synthetic_billing.csv` dataset does not specify
the currency or unit of its `cost` field.

- Currency: Not specified.
- Cost unit: Unspecified source cost units.
- No USD, INR, or other monetary currency is assumed.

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

The weighted metric uses total billing cost divided by total
active user-days. It is not the simple average of daily ratios.

### Cost Allocation Method

Daily shared billing costs are divided by the corresponding
daily active users. This is an allocation-based estimate,
not individual user-level consumption attribution.

## 6. Validation Results

| Validation | Result |
|---|---|
| Upstream DAU Source Validation | Passed |
| DAU/Billing Date Alignment | Passed |
| Missing DAU Values | 0 |
| Missing Billing Costs | 0 |
| Zero-DAU Days | 0 |
| Negative Cost Days | 0 |
| Days Without Billing | 0 |
| Cost Unit Documentation | Passed |
| Overall Validation | Passed |

Billing coverage: `22/22 days`

## 7. Exported Datasets

- `datasets/application usage/application_usage_dau_daily.parquet`
- `datasets/processed/aggregated/dau_daily.parquet`
- `datasets/processed/aggregated/dau_unit_economics_daily.parquet`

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
8. Application telemetry cleaning and DAU aggregation are performed upstream.

## 10. Conclusion

The DAU-based unit economics pipeline successfully integrates
validated application usage telemetry with daily synthetic billing data.

The analysis uses 365 upstream daily DAU records
and calculates unit economics for all 22 overlapping dates.

The analysis produced a weighted cost per active user of
4.4142 unspecified source cost units.

DAU source validation, date alignment, billing coverage,
data completeness, and cost-unit documentation checks passed.

The Parquet datasets, visualizations, JSON audit, and Markdown
findings report provide reproducible outputs for further FinOps analysis.

---

**Audit Status: COMPLETED**

**Cost Currency: Not Specified by Source Dataset**
