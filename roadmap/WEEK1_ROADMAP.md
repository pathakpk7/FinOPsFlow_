# FinOpsFlow: Week 1 Roadmap

**Theme:** Billing ingestion and OLAP foundation
**Scope:** Get AWS and Azure billing data into local Parquet files and query it with DuckDB.

## Goal

By the end of Week 1 the team has sample AWS and Azure billing datasets understood and documented, converted to Parquet by a Python ingestion pipeline, and loaded into DuckDB where basic SQL queries (such as total cloud cost) run correctly. This is the raw layer that Week 2's FOCUS 1.0 normalization will build on.

## Deliverables

| # | Deliverable | Output |
|---|-------------|--------|
| 1 | Project overview and Week 1 objectives | `../README.md`, `WEEK1_ROADMAP.md` |
| 2 | AWS and Azure sample datasets, organised and shared | `data/raw/aws/`, `data/raw/azure/` |
| 3 | Billing field documentation and data flow | `../aws/AWS_Billing_Fields.md`, `../azure/Azure_Billing_Fields.md`, `../documentation/FinOpsFlow_DataFlow_documentation.md` |
| 4 | Python ingestion pipeline (CSV to Parquet) | `finopsflow/ingest/` |
| 5 | DuckDB database with sample tables and SQL queries | `finopsflow/olap/`, `sql/` |
| 6 | Validation checklist and results | `../focus/FOCUS_Field_Mapping_Validation.md` |

## Proposed Repo Structure

```
finopsflow/
├── README.md
├── WEEK1_ROADMAP.md
├── data/                  # git-ignored (add .gitkeep)
│   ├── raw/{aws,azure}/
│   └── parquet/{aws,azure}/
├── docs/
│   ├── aws_fields.md
│   ├── azure_fields.md
│   ├── data_flow.md
│   └── validation_checklist.md
├── finopsflow/
│   ├── ingest/            # CSV reading, CSV-to-Parquet
│   └── olap/              # DuckDB setup and loading
├── sql/                   # test and cost queries
└── tests/
```

## Day-by-Day Team Plan

### Day 1: Setup and discovery
- [ ] Create the project overview
- [ ] Find sample AWS billing data
- [ ] Set up the Python project folder
- [ ] Install DuckDB

### Day 2: Objectives, Azure data and tooling checks
- [ ] Write the Week 1 objectives
- [ ] Find sample Azure billing data
- [ ] Test basic CSV reading in Python
- [ ] Test that the DuckDB installation works

### Day 3: AWS data deep-dive
- [ ] Document the AWS billing fields
- [ ] Inspect the AWS dataset columns
- [ ] Test reading the AWS CSV in Python
- [ ] Create a sample table in DuckDB

### Day 4: Azure data deep-dive
- [ ] Document the Azure billing fields
- [ ] Inspect the Azure dataset columns
- [ ] Test reading the Azure CSV in Python
- [ ] Load sample data into DuckDB

### Day 5: Data flow and conversion begins
- [ ] Document the data flow (raw CSV, Parquet, DuckDB)
- [ ] Identify the important billing fields (cost, usage, service, date, region, tags)
- [ ] Begin CSV-to-Parquet conversion
- [ ] Test basic SQL queries

### Day 6: Validation and cost queries
- [ ] Prepare the validation checklist
- [ ] Check for missing and unusual values
- [ ] Complete Parquet conversion and testing
- [ ] Calculate total cloud costs using SQL

### Day 7: Review and wrap-up
- [ ] Review all documentation and update the README
- [ ] Organise and share the datasets
- [ ] Verify the final ingestion outputs
- [ ] Verify the SQL queries and document the results

## Stretch Goals (if the team is ahead of schedule)

- Generate larger mock AWS CUR and Azure datasets (10M+ rows, seeded and reproducible) to test performance at scale
- Write partitioned Parquet (by billing period and provider) with ZSTD compression
- Benchmark DuckDB on aggregation queries at 1M, 10M and 50M rows and record results in `benchmarks/RESULTS.md`
- Optional comparison against ClickHouse in Docker

## Definition of Done

- [ ] AWS and Azure sample datasets are in the repo structure and documented
- [ ] Field documentation exists for both providers
- [ ] The ingestion pipeline converts both datasets from CSV to Parquet
- [ ] Both datasets are queryable in DuckDB and the total-cost query returns correct results
- [ ] The validation checklist is completed and any data issues are noted
- [ ] The README lets a new contributor reproduce everything

## Risks and Mitigations

| Risk | Mitigation |
|------|------------|
| Public sample data is small or incomplete | Use the stretch-goal generators to produce larger mock data |
| AWS and Azure columns differ widely | Document both field sets early (Days 3 and 4) and list the key fields to map in Week 2 |
| Large data files bloat the repo | Git-ignore `data/` and commit only small samples for tests |
| Costs do not reconcile between CSV and Parquet | Compare row counts and total cost at each step (validation checklist) |

## Handoff to Week 2

- Stable Parquet schemas for AWS and Azure, documented
- A list of the important billing fields per provider, ready for FOCUS 1.0 mapping
- Verified SQL queries and results as a baseline for the normalization engine
