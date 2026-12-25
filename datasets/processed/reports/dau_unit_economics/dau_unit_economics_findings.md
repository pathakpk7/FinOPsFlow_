
# DAU-Based Unit Economics Audit

## 1. Analysis Overview

| Attribute | Value |
|---|---|
| Project | FinOPsFlow |
| Analysis Period | December 10–31, 2025 |
| Analysis Duration | 22 days |
| Application Dataset | application_usage_events.csv |
| Billing Dataset | synthetic_billing.csv |

## 2. Application Usage Data Quality

| Metric | Result |
|---|---:|
| Original Records | 51,000 |
| Cleaned Records | 42,199 |
| Duplicate Events Removed | 8,801 |
| Unique Users | 2,997 |

## 3. Daily Active Users

DAU is calculated using:

`COUNT(DISTINCT UserID) GROUP BY EventDate`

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

## 5. Unit Economics

Formula:

`Cost per Active User = Daily Billing Cost / Daily Active Users`

| Metric | Result |
|---|---:|
| Weighted Cost per Active User | 4.4142 |
| Average Daily Cost per Active User | 4.6202 |

The weighted metric is calculated as total billing cost divided by total active user-days.

## 6. Validation Results

| Validation | Result |
|---|---|
| DAU/Billing Date Alignment | Passed |
| Missing DAU Values | 0 |
| Missing Billing Costs | 0 |
| Zero-DAU Days | 0 |
| Negative Cost Days | 0 |
| Billing Coverage | 100% |

## 7. Exported Datasets

- `datasets/processed/cleaned/application_usage_events_cleaned.parquet`
- `datasets/processed/aggregated/dau_daily.parquet`
- `datasets/processed/aggregated/dau_unit_economics_daily.parquet`

## 8. Visualizations

- `daily_dau_trend.png`
- `daily_cost_per_active_user.png`
- `billing_cost_vs_dau.png`

## 9. Limitations

1. Analysis is limited to 22 overlapping days.
2. Synthetic billing data is used.
3. Cost per active user represents allocated shared billing cost per active user, not individual user-level consumption.
4. The results should not be interpreted as annual unit economics.

## 10. Conclusion

The DAU-based unit economics pipeline successfully integrates application usage telemetry with daily billing data.

Daily distinct active users and cost per active user were calculated for all 22 overlapping dates. Data alignment and completeness checks passed.

The resulting Parquet datasets and visualizations provide reproducible outputs for further FinOps analysis.
