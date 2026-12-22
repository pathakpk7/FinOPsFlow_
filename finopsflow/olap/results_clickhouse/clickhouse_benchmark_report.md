# ClickHouse Performance Benchmark (synthetic data)

> **The dataset used is SYNTHETIC.** It contains 5 million generated AWS EC2 records and 5 million generated Azure VM records (10 million rows, 24 unified FOCUS columns). It is not real billing data. The original Parquet file was only read, never modified.

## Environment and configuration

| Item | Value |
|---|---|
| Date | 2026-12-22 12:21 |
| ClickHouse version | 27.1.1.1592 |
| OS (where the server runs) | Linux 6.18.58.1-microsoft-standard-WSL2 |
| CPU | 11th Gen Intel(R) Core(TM) i5-1135G7 @ 2.40GHz |
| Logical CPU cores | 8 |
| RAM visible to this machine / WSL (GB) | 3.7 |
| Python | 3.14.4 |
| max_threads | auto(8) |
| max_memory_usage | 0 |
| query cache | disabled (use_query_cache=0) |

## 1. Load confirmation

- Source file: `aws_azure_focus_aligned_10m.parquet` (10,000,000 rows)
- Table `finopsflow_billing`: **10,000,000 rows** (expected 10,000,000): **all records loaded**
- Engine: MergeTree, ORDER BY `tuple()`, loaded in 16.4 s
- Storage: 254.9 MB compressed, 4,275.0 MB uncompressed, 12 part(s)

## 2. Table schema

```sql
CREATE TABLE default.finopsflow_billing
(
    `BillingAccountId` Nullable(String),
    `SubAccountId` Nullable(String),
    `BillingPeriodStart` Nullable(DateTime64(9, 'UTC')),
    `BillingPeriodEnd` Nullable(DateTime64(9, 'UTC')),
    `ChargePeriodStart` Nullable(DateTime64(9, 'UTC')),
    `ChargePeriodEnd` Nullable(DateTime64(9, 'UTC')),
    `BillingCurrency` Nullable(String),
    `ChargeCategory` Nullable(String),
    `BilledCost` Nullable(Float64),
    `EffectiveCost` Nullable(Float64),
    `ProviderName` Nullable(String),
    `PublisherName` Nullable(String),
    `InvoiceIssuerName` Nullable(String),
    `ServiceName` Nullable(String),
    `ServiceCategory` Nullable(String),
    `ResourceId` Nullable(String),
    `ResourceName` Nullable(String),
    `RegionId` Nullable(String),
    `ResourceType` Nullable(String),
    `PricingQuantity` Nullable(Float64),
    `PricingUnit` Nullable(String),
    `ListUnitPrice` Nullable(Float64),
    `SyntheticRecord` Nullable(Bool),
    `DataSource` Nullable(String)
)
ENGINE = MergeTree
ORDER BY tuple()
SETTINGS index_granularity = 8192
```

## 3. Benchmark query

```sql
SELECT
    toStartOfMonth(BillingPeriodStart) AS BillingMonth,
    SUM(EffectiveCost) AS TotalEffectiveCost
FROM finopsflow_billing
GROUP BY BillingMonth
ORDER BY BillingMonth;
```

## 4. Execution times

Run 1 is the first run (ClickHouse caches dropped; OS page cache NOT dropped). Runs 2 to 10 are warm (data already in the OS page cache and ClickHouse caches). Times are the server-reported execution time; wall time includes the HTTP round trip.

| Run | Type | Server time (s) | Wall time (s) | Rows read | MB read |
|---:|---|---:|---:|---:|---:|
| 1 | cold | 0.4138 | 0.4209 | 10,000,000 | 152.6 |
| 2 | warm | 0.2370 | 0.2396 | 10,000,000 | 152.6 |
| 3 | warm | 0.2390 | 0.2409 | 10,000,000 | 152.6 |
| 4 | warm | 0.4171 | 0.4186 | 10,000,000 | 152.6 |
| 5 | warm | 0.1713 | 0.1727 | 10,000,000 | 152.6 |
| 6 | warm | 0.1697 | 0.1710 | 10,000,000 | 152.6 |
| 7 | warm | 0.2074 | 0.2085 | 10,000,000 | 152.6 |
| 8 | warm | 0.1748 | 0.1762 | 10,000,000 | 152.6 |
| 9 | warm | 0.1811 | 0.1840 | 10,000,000 | 152.6 |
| 10 | warm | 0.1638 | 0.1652 | 10,000,000 | 152.6 |

- Cold / first run: **0.4138 s**
- Warm runs: min 0.1638 s, median **0.1811 s**, max 0.4171 s

## 5. Query result (monthly EffectiveCost)

| BillingMonth | TotalEffectiveCost |
|---|---:|
| 2026-12-01 | 16,466,659.87 |

## 6. Target (under 1 second over 10 million rows)

- Cold / first run: **target achieved** (0.4138 s)
- Warm median: **target achieved** (0.1811 s)

## 7. Notes and limitations

- Synthetic dataset; results show the engine's speed on this data, not on real billing data.
- Measured on one machine (11th Gen Intel(R) Core(TM) i5-1135G7 @ 2.40GHz, 8 logical cores, 3.7 GB RAM visible). If the server runs in WSL2, it runs in a virtual machine on Windows, so absolute numbers can differ from native Linux.
- Cold-cache status: first run (ClickHouse caches dropped; OS page cache NOT dropped).
- ClickHouse query cache: disabled (use_query_cache=0), so repeated runs execute the query again.
- No sorting key was used (ORDER BY tuple()) unless stated above; a sorting key or a materialized view can make this query faster.