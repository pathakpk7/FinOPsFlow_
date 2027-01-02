# Anomaly Detection – Architecture and Data Analysis

## 1. Objective

This document describes the existing anomaly-related work in FinOpsFlow, available billing datasets, reusable analytical approaches, and the proposed architecture for cloud cost anomaly detection and webhook integration.

The objective is to detect unusual cloud expenditure, identify affected resources, classify anomalies by severity, and provide results to the existing dashboard.

## 2. Existing Repository Analysis

The following files and implementations were inspected.

| File / Location | Existing Functionality |
|---|---|
| `analysis/notebooks/05_data_cleaning.ipynb` | IQR-based outlier exploration |
| `analysis/notebooks/04_duplicate_analysis.ipynb` | Duplicate detection and duplicate severity classification |
| `datasets/cloud_cost_analysis-main/cloud_cost_usage.ipynb` | Resource-level cost comparison and rolling time-series anomaly experiments |
| `documentation/FinOpsFlow_DataFlow_documentation.md` | Proposed anomaly detection and alert architecture |
| `finopsflow/olap/sql/cost_analysis_queries.sql` | Resource-wise top-15 cost aggregation |

The existing notebook implementations provide useful statistical references but are not production-ready anomaly detection modules.

The repository inspection did not identify a dedicated production anomaly detection module, configurable cost-anomaly thresholds, or webhook notification implementation.

## 3. Existing Statistical Approaches

The historical cloud-cost analysis notebook contains two relevant approaches.

### Resource-Level Peer Comparison

- Calculates average daily expenditure for each resource.
- Compares resource expenditure against service-level peer statistics.
- Uses a threshold based on the peer mean plus two standard deviations.

### Rolling Time-Series Detection

- Calculates a rolling seven-observation mean and standard deviation.
- Excludes the current observation from the historical baseline.
- Uses the rolling mean plus 2.5 standard deviations as an experimental threshold.

These approaches can be used as references when developing the FinOpsFlow detector.

## 4. Available Data Sources

### 4.1 Unified Cloud Billing

**DuckDB model:** `int_cloud_billing`

Important fields include:

- `source_provider`
- `provider_name`
- `charge_date`
- `billing_currency`
- `effective_cost`
- `charge_category`
- `service_category`
- `service_name`
- `resource_id`
- `provider_charge_type`

Verified data profile:

| Metric | AWS | Azure |
|---|---:|---:|
| Billing records | 163 | 135,253 |
| Distinct billing dates | 6 | 19 |
| Unique resource IDs | 3 | 641 |
| Missing resource IDs | 103 | 0 |
| Negative-cost records | 27 | 40,143 |
| Zero-cost records | 73 | 4,270 |

AWS negative records belong to the Credit charge category. Azure negative records occur under Usage and require further accounting interpretation.

After aggregating billing entries by resource and date:

| Metric | AWS | Azure |
|---|---:|---:|
| Resource-days | 12 | 11,724 |
| Negative net-cost days | 0 | 0 |
| Zero net-cost days | 6 | 382 |
| Positive net-cost days | 6 | 11,342 |
| Net cost | 0.00 | 35,445.86 |

The AWS result covers only records with resource identifiers and does not represent total AWS expenditure.

### 4.2 Resource History

Azure resource history across the available 19 dates:

| Metric | Result |
|---|---:|
| Total resources | 641 |
| Resources with at least 7 observations | 625 |
| Resources with at least 14 observations | 623 |
| Resources with all 19 dates | 566 |
| Resources with missing dates | 75 |

Missing billing dates should not automatically be treated as zero expenditure without validating their meaning.

### 4.3 Cost Per Active User

**DuckDB model:** `fct_cost_per_user`

Available fields:

- `usage_date`
- `total_cost`
- `total_credits`
- `billing_record_count`
- `daily_active_users`
- `cost_per_active_user`

Verified profile:

- 22 daily records.
- Date range: December 10–31, 2025.
- No null CPAU values.
- No zero-DAU days.
- No negative CPAU values.

A seven-observation rolling baseline can be calculated using previous observations, excluding the current date. The first seven observations do not have a complete baseline.

## 5. Synthetic Testing Dataset

**Location:** `datasets/cloud_cost_anamoly/`

Available files:

- `synthetic_billing.csv`
- `synthetic_metrics.jsonl`
- `assets.json`
- `README.txt`

Verified billing dataset profile:

- 10,950 records.
- 365 dates.
- 30 projects.
- 4 instance identifiers.
- Total cost: 330,917.42.
- Total credits: 1,900.45.

An instance can appear in multiple projects, and project-instance-service combinations can span multiple regions.

The candidate grouping key for controlled testing is:

`project_id + instance + service + region + sku`

The grouping should be finalized after confirming the dataset's semantics.

High-cost records are candidate spikes, not confirmed ground-truth anomalies.

## 6. Proposed Implementation Architecture

### Proposed Modules

```text
finopsflow/
    anomaly/
        __init__.py
        anomaly_detection.py
        anomaly_config.py
        webhook_notifier.py
        anomaly_output.py
```

These are proposed modules and have not yet been implemented.

### Detection Workflow

1. Read cloud billing and CPAU data from existing DuckDB models.
2. Aggregate billing costs by date, provider, and resource.
3. Normalize resource identifiers.
4. Handle credits and billing adjustments appropriately.
5. Establish historical cost baselines.
6. Calculate Z-scores and percentage deviations.
7. Identify unusual cost increases and decreases.
8. Classify anomalies by severity.
9. Generate dashboard-compatible output.
10. Send webhook notifications when configured.
11. Validate the results using historical and synthetic data.

### Preliminary Detection Strategy

A configurable statistical rolling-baseline approach is proposed for evaluation.

- Azure: evaluate resource-level detection using sufficient historical observations.
- AWS: investigate alternative detection or insufficient-history handling because resource-level coverage is limited.
- CPAU: use the existing `cost_per_active_user` measure.
- Synthetic dataset: use controlled normal-period and spike testing.

The final algorithm and thresholds will be determined after validation.

## 7. Frontend Integration

Prasoon confirmed the existing frontend endpoint:

`GET /api/dashboard/anomalies`

The expected response contains:

- `summary`
- `cloud_cost_anomalies`
- `cpau_anomalies`

The frontend supports cloud-cost and CPAU anomaly records, severity filters, anomaly tables, and summary KPIs.

Important fields include:

- `actual_value`
- `baseline_mean`
- `baseline_stddev`
- `z_score`
- `pct_deviation`
- `is_outlier`
- `severity`
- `direction`
- `detection_method`
- `notification_status`

Notification status supports `sent`, `failed`, `skipped`, or `null`.

Notification status must reflect actual webhook results. Successful delivery must not be reported before the webhook confirms it.

The existing frontend response contract should be preserved.

## 8. Team Dependencies

| Member | Responsibility | Dependency |
|---|---|---|
| Prasoon | Frontend and API integration | API integration details |
| Yash | Validated billing data and resource identifiers | Confirm production dataset and resource-ID expectations |
| Bhanu | DuckDB analytics and resource aggregation | Confirm reusable daily resource-level aggregation |
| Aasrita | Anomaly detection and webhook integration | Develop and integrate the detection modules |

The frontend response contract has been confirmed by Prasoon. Further data and aggregation confirmations from Yash and Bhanu are pending.

## 9. Risks and Limitations

1. AWS resource-level data has limited historical coverage.
2. Azure contains negative billing entries requiring accounting validation.
3. Missing resource-days must not automatically be treated as zero expenditure.
4. CPAU currently has only 22 daily observations.
5. Synthetic high-cost records are not verified anomaly labels.
6. Webhook delivery requires a confirmed endpoint and successful integration.
7. Backend integration details need coordination with the frontend team.

## 10. Validation Strategy

The implementation will be validated using:

- Normal expenditure periods.
- Artificially injected cost spikes.
- Cost drops.
- Insufficient historical observations.
- Missing resource identifiers.
- Credits and negative adjustments.
- Zero-cost periods.
- CPAU baseline behaviour.
- Severity classification.
- Webhook success and failure handling.
- Frontend API response compatibility.

## 11. Conclusion

The repository contains reusable statistical experiments, existing DuckDB billing and CPAU models, resource-wise aggregation queries, and a synthetic dataset suitable for controlled anomaly testing.

The proposed implementation will reuse existing data models, introduce configurable anomaly detection and severity classification, integrate webhook notifications, and provide results compatible with the existing FinOpsFlow dashboard.

The implementation will be coordinated with the data, analytics, and frontend team members to avoid duplicating existing functionality.
