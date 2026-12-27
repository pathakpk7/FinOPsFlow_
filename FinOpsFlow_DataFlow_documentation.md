FinOpsFlow – Data Flow Documentation

1. Introduction

FinOpsFlow is a Cloud Cost Intelligence and Unit Economics Engine designed to process billing data from different cloud providers and convert it into a standardized format for cost analysis.
The system uses AWS and Azure billing datasets as input sources. The data passes through ingestion, storage, normalization, database processing and analytics stages before being presented through a financial dashboard.

2. Data Sources

The project uses two main billing data sources:
  - AWS Cost and Usage Report (CUR): Contains detailed information about AWS cloud resource usage and associated costs.
  - Azure Billing Dataset: Contains cloud consumption and cost information for Azure services.
These datasets have different column names, formats and billing structures.

3. Data Ingestion

The ingestion stage reads the original billing datasets using Python.
The process involves:
  - Reading AWS and Azure CSV files.
  - Inspecting column names and data types.
  - Identifying missing or invalid values.
  - Preparing the datasets for further processing.

4. Data Storage

After ingestion, the billing data is intended to be stored in local Parquet files.
Parquet is a columnar file format suitable for analytical workloads and efficient data processing.

5. FOCUS Normalization

AWS and Azure use different billing structures. Therefore, their billing records must be transformed into a common format.
The FinOps Open Cost and Usage Specification (FOCUS) provides a standardized structure for representing cloud billing data.
The normalization stage maps provider-specific billing information to appropriate FOCUS fields while respecting their definitions and cost semantics.

6. Database Processing

The normalized billing data is loaded into DuckDB or ClickHouse.
These analytical databases support queries and aggregations over large billing datasets.
The database layer is used to organize billing information and support efficient cost analysis.

7. Analytics and dbt Processing

The analytics stage uses dbt models to transform and aggregate normalized billing records.
Planned aggregations include:
  - Daily cloud costs.
  - Costs by cloud account.
  - Costs by service category.
  - Monthly effective cost.

8. Unit Economics

The normalized cloud cost data can be combined with application telemetry, such as Daily Active Users (DAU).
This enables calculations such as:
  - Cost per active user.
  - Cost per premium user, when premium-user counts are available.
  - Cost per API call, when API usage data is available.

 9. Anomaly Detection

The system is intended to analyze daily cloud spending and identify unusual cost changes.
A Python-based anomaly detection algorithm can be used to identify potentially unusual spending patterns.
Detected anomalies can be used to generate alerts.

10. Financial Dashboard

The final stage presents the processed information through a financial dashboard.
Planned dashboard features include:
  - Total cloud expenditure.
  - Daily and monthly cost trends.
  - Cost breakdown by provider and service.
  - Cost per unit metrics.
  - Anomaly alerts.
  - Sankey and waterfall visualizations.

11. Conclusion

The FinOpsFlow data flow converts different cloud billing datasets into a common analytical structure. This enables unified cloud cost analysis, unit economics calculations and anomaly monitoring through a centralized financial dashboard.

```mermaid
flowchart TD
    A["AWS CUR + Azure Billing CSVs<br/>Original Cloud Billing Dataset"]
    B["Python Data Ingestion<br/>Read, Inspect and Process Source Files"]
    C["Local Parquet Storage<br/>Structured Intermediate Billing Data"]
    D["FOCUS Normalization<br/>Transform Provider Data into a Common Billing Schema"]
    E["DuckDB or ClickHouse<br/>Store and Query Normalized Billing Records"]
    F["dbt Analytic Models<br/>Aggregate and Transform Cloud Cost"]
    G["Unit Economics + Anomaly Detection<br/>Cost per User, Cost per API Call and Unusual Spending"]
    H["Financial Dashboard<br/>KPI Cards, Cost Trends, Sankey and Waterfall Charts"]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
```
