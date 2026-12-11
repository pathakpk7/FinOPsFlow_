FinOpsFlow – Week 1 Objectives

1. Introduction

Week 1 focuses on understanding the FinOpsFlow project, collecting sample cloud billing datasets, exploring their structure, and preparing the basic data processing environment.
The main purpose is to understand how cloud billing information can be collected, inspected, and prepared for further analysis.

2. Objectives

The following objectives are planned for Week 1:
  2.1 Collect Cloud Billing Datasets
    - Obtain sample AWS Cost and Usage Report (CUR) data.
    - Obtain sample Azure billing data.
    - Organize the available datasets for project use.
    - Identify the source and format of each dataset.
  2.2 Understand Billing Data
    - Examine the structure of the available billing files.
    - Identify important columns and their meanings.
    - Understand fields such as service, region, resource ID, usage amount, and cost.
    - Identify missing, unusual, or inconsistent values.
  2.3 Explore Data Ingestion
    - Understand how billing files can be read using Python.
    - Explore CSV and Parquet file formats.
    - Test basic reading of the available datasets.
    - Understand the initial data ingestion process.
  2.4 Prepare the Database Environment
    - Set up DuckDB for analytical queries.
    - Understand how billing data can be loaded into DuckDB.
    - Perform basic queries on sample billing records.
  2.5 Initial Cost Analysis
    - Calculate total cloud expenditure from available sample data.
    - Explore costs by service, team, region, and environment where the required fields are available.
    - Understand how billing records can support further cost analysis.

 3. Expected Deliverables

At the end of Week 1, the expected deliverables are:

  1. Available sample AWS and Azure billing datasets.
  2. Initial understanding of billing data fields.
  3. Basic Python data-reading and ingestion tests.
  4. Initial exploration of CSV and Parquet formats.
  5. DuckDB setup and basic SQL queries.
  6. Initial project documentation.

 4. Expected Outcome

  By the end of Week 1, we will  have a basic understanding of cloud billing datasets, their structure, and the initial tools required to process and analyse them.
  The collected information and completed setup activities will provide the foundation for the next project phase: standardizing billing data using the FOCUS specification.

5. Scope Note

These are the planned Week 1 objectives. Actual completion will depend on the availability of AWS and Azure billing datasets and the progress of the respective implementation tasks.
