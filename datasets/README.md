# FinOpsFlow — Dataset Repository

This directory contains the datasets used for the FinOpsFlow project, covering cloud billing, cost analysis, resource utilization, reservation optimization, anomaly detection, and standardized cloud cost reporting.

The project uses a combination of datasets stored in this GitHub repository and supplementary Azure billing exports hosted on Google Drive.

## Dataset Sources

| Source | Description | Access |
|---|---|---|
| GitHub Repository | Version-controlled datasets used for development, analysis, and experimentation. | [Browse Datasets](https://github.com/pathakpk7/FinopsFlow/tree/main/datasets) |
| Google Drive | Supplementary Azure Enterprise Agreement (EA) billing and pricing exports. | [Access Complete Dataset Collection](https://drive.google.com/drive/folders/1qIx-FVKfiPGUmf6DUrXbyLGBIaX5NtLY?usp=sharing) |

**Important:** GitHub should be treated as the primary reference for datasets committed to the project. Google Drive provides additional billing exports that may be required for specific analysis and integration tasks.

---

## 1. Repository Structure

```text
datasets/
│
├── FOCUS-1.0/
│   ├── README.md
│   ├── focus_data_table.csv.gz
│   ├── focus_data_table.sql.gz
│   ├── focus_sample.csv
│   ├── focus_sample_10000.csv
│   └── focus_sample_100000.csv.gz
│
├── application usage/
│   └── application_usage_events.csv
│
├── azure-billing/
│   ├── EA-Reservations-Details.csv
│   ├── EA-Reservations-Recommendations.csv
│   ├── EA-Reservations-Transactions.csv
│   ├── MCA-Reservations-Details.csv
│   ├── MCA-Reservations-Recommendations.csv
│   └── MCA-Reservations-Transactions.csv
│
├── cloud_cost_analysis-main/
│   ├── README.md
│   ├── cloud_cost_usage.csv
│   └── cloud_cost_usage.ipynb
│
└── cloud_cost_anamoly/
    ├── README.txt
    ├── assets.json
    ├── synthetic_billing.csv
    └── synthetic_metrics.jsonl
```

---

## 2. Dataset Documentation

### 2.1 FOCUS 1.0 Dataset

**Directory:** `FOCUS-1.0/`

This dataset contains anonymized sample cloud billing data structured around the FinOps Open Cost and Usage Specification (FOCUS).

It includes sample billing information from multiple cloud providers.

**Available files:**

| File | Description |
|---|---|
| `focus_data_table.csv.gz` | Full sample dataset in compressed CSV format. |
| `focus_data_table.sql.gz` | Full sample dataset in SQL format. |
| `focus_sample.csv` | 1,000-row sample. |
| `focus_sample_10000.csv` | 10,000-row sample. |
| `focus_sample_100000.csv.gz` | 100,000-row sample. |

**Cloud providers represented:**
- Amazon Web Services (AWS)
- Microsoft Azure
- Google Cloud
- Oracle Cloud

**Recommended applications:**
- Standardized cloud billing analysis.
- Multi-cloud cost comparison.
- Cloud expenditure reporting.
- FOCUS-based data transformation.
- Development and testing of the unified billing data model.

**Data note:** The dataset is anonymized sample data, not live customer billing information.

---

### 2.2 Application Usage Dataset

**Directory:** `application usage/`

**File:** `application_usage_events.csv`

This dataset contains application usage event records.

**Potential applications:**
- Application usage analysis.
- Resource consumption analysis.
- Usage-based cost allocation.
- Identifying usage patterns.
- Supporting cost attribution across applications.

The exact schema and available fields should be inspected before implementing transformations or joining this dataset with billing records.

---

### 2.3 Azure Billing and Reservations Dataset

**Directory:** `azure-billing/`

This directory contains Microsoft Azure reservation-related billing exports for Enterprise Agreement (EA) and Microsoft Customer Agreement (MCA) billing arrangements.

**Available files:**

| File | Description |
|---|---|
| `EA-Reservations-Details.csv` | Enterprise Agreement reservation details. |
| `EA-Reservations-Recommendations.csv` | Enterprise Agreement reservation recommendations. |
| `EA-Reservations-Transactions.csv` | Enterprise Agreement reservation transactions. |
| `MCA-Reservations-Details.csv` | Microsoft Customer Agreement reservation details. |
| `MCA-Reservations-Recommendations.csv` | Microsoft Customer Agreement reservation recommendations. |
| `MCA-Reservations-Transactions.csv` | Microsoft Customer Agreement reservation transactions. |

**Recommended applications:**
- Reservation utilization analysis.
- Reservation purchase recommendations.
- Reservation transaction analysis.
- Identifying potential cloud savings.
- Comparing EA and MCA reservation data.

This dataset is particularly relevant to identifying opportunities to reduce Azure infrastructure expenditure through reservation optimization.

---

### 2.4 Cloud Cost and Usage Analysis Dataset

**Directory:** `cloud_cost_analysis-main/`

This dataset supports cloud expenditure analysis using a synthetic dataset designed to resemble AWS Cost and Usage Report (CUR) structures.

**Available files:**

| File | Description |
|---|---|
| `cloud_cost_usage.csv` | Cloud cost and usage records. |
| `cloud_cost_usage.ipynb` | Jupyter Notebook containing the analysis. |
| `README.md` | Dataset background, methodology, and findings. |

**Dataset characteristics documented in its original README:**
- 66,427 rows.
- 18 months of billing records.
- 5 teams.
- 8 cloud services.
- 4 regions.
- 3 environments: production, staging, and development.

**Available analytical dimensions include:**
- Date
- Team
- Service
- Region
- Resource ID
- Environment
- Instance type
- Usage amount
- Unit cost
- Total cost

**Recommended applications:**
- Exploratory data analysis.
- Cloud expenditure trends.
- Team-wise and service-wise cost attribution.
- Resource-level anomaly detection.
- Identification of underutilized resources.
- Cloud cost optimization reporting.

**Important:** The original dataset documentation identifies this as synthetic data. Its reported analytical findings should not be interpreted as verified savings from a real organization.

---

### 2.5 Cloud Cost Anomaly Dataset

**Directory:** `cloud_cost_anamoly/`

This directory contains synthetic cloud billing and infrastructure metrics for experimentation with anomaly detection.

**Available files:**

| File | Description |
|---|---|
| `synthetic_billing.csv` | Synthetic daily billing records. |
| `synthetic_metrics.jsonl` | Synthetic CPU utilization metrics. |
| `assets.json` | Sample cloud asset records. |
| `README.txt` | Dataset documentation and source information. |

**Dataset characteristics:**

| Dataset | Documented Records |
|---|---:|
| Synthetic billing | 10,950 daily billing rows |
| Synthetic metrics | 1,460 daily CPU metric records |
| Cloud assets | 4 sample asset records |

**Recommended applications:**
- Cloud cost anomaly detection.
- Billing spike identification.
- CPU utilization analysis.
- Infrastructure monitoring.
- Correlation between resource utilization and expenditure.
- Experimentation with machine learning models.

**Important:** These are synthetic records. The source does not provide explicit row-level anomaly labels. Not every cost spike should automatically be treated as a confirmed anomaly.

---

## 3. Supplementary Google Drive Datasets

Additional Azure billing and pricing exports are maintained in Google Drive.

**Google Drive Repository:**

[Open FinOpsFlow Supplementary Datasets](https://drive.google.com/drive/folders/1qIx-FVKfiPGUmf6DUrXbyLGBIaX5NtLY?usp=sharing)

The uploaded files visible in the shared folder include:

| File | Description |
|---|---|
| `EA-Cost-Actual.csv` | Azure Enterprise Agreement actual cost export. |
| `EA-Prices.csv` | Azure Enterprise Agreement pricing data. |
| `EA-Cost-FOCUS_1.0...` | Additional FOCUS 1.0-related cost export. |
| `EA-Cost-...` | Additional Azure cost export. |
| `EA-Cost-...` | Additional Azure cost export. |

*Note: Some filenames are truncated in the available folder screenshot. Refer to Google Drive for their complete names.*

These files can supplement the repository's existing Azure reservation datasets with additional cost and pricing information.

**Recommended applications:**
- Azure actual expenditure analysis.
- Cost-versus-pricing comparisons.
- Enterprise Agreement billing analysis.
- Effective cost calculations.
- FOCUS 1.0 transformation and validation.
- Cloud expenditure reconciliation.

---

## 4. Recommended Dataset Usage

The following mapping can help team members select appropriate datasets for different project components.

| Project Component | Recommended Dataset |
|---|---|
| Multi-cloud cost standardization | FOCUS 1.0 |
| Azure billing analysis | Azure Billing + Google Drive EA exports |
| Reservation optimization | Azure Reservations |
| Application usage analysis | Application Usage |
| Cost trend analysis | Cloud Cost Analysis |
| Anomaly detection | Cloud Cost Anomaly |
| Resource utilization analysis | Synthetic Metrics |
| Pricing and actual cost comparison | Google Drive EA Cost + EA Prices |

These are recommended uses, not mandatory assignments. The final dataset selection should depend on the requirements of each module.

---

## 5. Data Handling Guidelines

All team members must follow these guidelines when working with project datasets.

1. **Preserve original files:** Do not overwrite, rename, or delete the original datasets.
2. **Use working copies:** Perform preprocessing, cleaning, and experimentation on separate copies.
3. **Document transformations:** Record changes made during data cleaning and preprocessing.
4. **Maintain reproducibility:** Keep preprocessing scripts and notebooks in the appropriate project directories.
5. **Validate schemas:** Inspect column names, data types, missing values, and duplicate records before analysis.
6. **Handle sensitive information carefully:** Do not commit confidential billing information, credentials, or customer identifiers.
7. **Avoid unnecessary duplication:** Do not upload multiple copies of large datasets into GitHub.
8. **Document external sources:** Record dataset origin, download location, and relevant licensing or attribution information.

---

## 6. Recommended Workflow

```text
       DATA SOURCES
            |
     +------+------+
     |             |
   GitHub       Google Drive
     |             |
     +------+------+
            |
      DATA INSPECTION
            |
      DATA VALIDATION
            |
      DATA PREPROCESSING
            |
       DATA CLEANING
            |
      COST STANDARDIZATION
            |
      ANALYSIS & MODELING
            |
      OPTIMIZATION INSIGHTS
            |
       FINAL REPORTING
```

Each dataset should be inspected independently before integration. Different cloud providers and billing exports may use different naming conventions, currencies, billing periods, and cost definitions.

---

## 7. Important Notes

- The GitHub repository contains the version-controlled project datasets.
- Google Drive contains supplementary Azure billing and pricing exports.
- Synthetic datasets must be clearly distinguished from actual billing exports.
- Do not assume that similarly named columns across different providers have identical meanings.
- Validate currency, billing periods, and cost definitions before combining records.
- Preserve the original source data for reconciliation and reproducibility.

---

## 8. References

- [FinOpsFlow Main Repository](https://github.com/pathakpk7/FinopsFlow)
- [FinOpsFlow Datasets](https://github.com/pathakpk7/FinopsFlow/tree/main/datasets)
- [FOCUS Specification](https://focus.finops.org/)
- [FinOps Foundation](https://www.finops.org/)
- [Microsoft FinOps Toolkit](https://microsoft.github.io/finops-toolkit/)
- [Supplementary Google Drive Datasets](https://drive.google.com/drive/folders/1qIx-FVKfiPGUmf6DUrXbyLGBIaX5NtLY?usp=sharing)

---

## Large Dataset Storage

The following large datasets are hosted on Google Drive to avoid unnecessary Git repository size and Git LFS usage.

**Google Drive:** https://drive.google.com/drive/folders/1qIx-FVKfiPGUmf6DUrXbyLGBIaX5NtLY?usp=drive_link

### Azure Billing Datasets
- EA-Cost-Actual.csv
- EA-Cost-Amortized.csv
- EA-Cost-FOCUS_1.0.csv
- EA-Cost-FOCUS_1.0-preview.csv
- EA-Prices.csv

### FOCUS 1.0 Full Datasets
- focus_data_table.csv.gz
- focus_data_table.sql.gz

Download these files from the shared Google Drive folder when required for data ingestion, processing, analytics, or testing.

The smaller sample datasets and supporting documentation remain available in this repository.

**FinOpsFlow — Turning Cloud Cost Data into Actionable Optimization Insights.**