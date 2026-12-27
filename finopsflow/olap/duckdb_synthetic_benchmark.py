"""Member 4 - DuckDB benchmark on the SYNTHETIC 10-million-row AWS + Azure FOCUS file.

Runs the same query as the ClickHouse benchmark, so the two engines can be compared on the same data:
    SUM(EffectiveCost) grouped by month of BillingPeriodStart

Two ways are timed: (a) from a DuckDB table loaded from the file, (b) straight from the Parquet file.
The Parquet file is only read, never modified. The data is synthetic and the report says so.

Usage:
    python finopsflow/olap/duckdb_synthetic_benchmark.py --parquet datasets/processed/synthetic/aws_azure_focus_aligned_10m.parquet
"""
import argparse
import csv
import os
import platform
import statistics
import sys
import time
from datetime import datetime
from pathlib import Path

import duckdb

sys.path.insert(0, str(Path(__file__).parent))
from performance_benchmark import cpu_description, os_description, physical_cores, total_ram_gb  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--parquet", required=True)
ap.add_argument("--db", default="synthetic_benchmark.duckdb", help="separate database file (ignored by Git)")
ap.add_argument("--table", default="synthetic_billing")
ap.add_argument("--expect-rows", type=int, default=10_000_000)
ap.add_argument("--runs", type=int, default=10)
ap.add_argument("--out", default=str(Path(__file__).parent / "results_synthetic_duckdb"))
args = ap.parse_args()

pq = Path(args.parquet)
if not pq.exists():
    sys.exit(f"File not found: {pq}")
src = f"read_parquet('{pq.as_posix()}')"
LOG = []


def say(t=""):
    print(t, flush=True)
    LOG.append(t)


con = duckdb.connect(args.db)
say("=" * 78)
say("DuckDB benchmark (SYNTHETIC dataset)")
say("=" * 78)

# ---- load
say(f"Loading {pq.name} ({pq.stat().st_size / 1048576:,.1f} MB) into table {args.table} ...")
t0 = time.perf_counter()
con.execute(f"CREATE OR REPLACE TABLE {args.table} AS SELECT * FROM {src}")
load_s = time.perf_counter() - t0
rows = con.execute(f"SELECT COUNT(*) FROM {args.table}").fetchone()[0]
src_rows = con.execute(f"SELECT COUNT(*) FROM {src}").fetchone()[0]
ok = rows == args.expect_rows
say(f"  loaded in {load_s:.1f} s: {rows:,} rows (expected {args.expect_rows:,}) -> "
    f"{'ALL RECORDS LOADED' if ok else 'ROW COUNT MISMATCH'}; source file has {src_rows:,} rows")
schema = con.execute(f"DESCRIBE {args.table}").df()[["column_name", "column_type"]]
say(f"\nSchema ({len(schema)} columns):")
say(schema.to_string(index=False))

# ---- benchmark
QUERY = "SELECT date_trunc('month', BillingPeriodStart) AS BillingMonth, SUM(EffectiveCost) AS TotalEffectiveCost " \
        "FROM {src} GROUP BY BillingMonth ORDER BY BillingMonth"
env = {
    "Date": datetime.now().strftime("%Y-%m-%d %H:%M"),
    "OS": os_description(), "CPU": cpu_description(),
    "Physical CPU cores": physical_cores(), "Logical CPU cores": os.cpu_count(),
    "RAM (GB)": total_ram_gb(), "Python": platform.python_version(), "DuckDB version": duckdb.__version__,
    "DuckDB threads": con.execute("SELECT current_setting('threads')").fetchone()[0],
    "DuckDB memory limit": con.execute("SELECT current_setting('memory_limit')").fetchone()[0],
}
results = {}
last = None
for label, source in (("table", args.table), ("parquet file", src)):
    sql = QUERY.format(src=source)
    runs = []
    say(f"\nQuery on the {label}:\n  " + sql)
    for i in range(1, args.runs + 1):
        t0 = time.perf_counter()
        last = con.execute(sql).fetchall()
        runs.append(time.perf_counter() - t0)
        say(f"  run {i:>2}: {runs[-1]:.4f} s")
    results[label] = runs

say("\nQuery result (monthly EffectiveCost):")
for m, c in last:
    say(f"  {str(m)[:10]}  {float(c):>20,.2f}")

say("\nSummary:")
for label, runs in results.items():
    rest = runs[1:] or runs
    say(f"  {label:<13} first run {runs[0]:.4f} s; later runs min {min(rest):.4f}, "
        f"median {statistics.median(rest):.4f}, max {max(rest):.4f} s -> "
        f"{'under' if statistics.median(rest) < 1 else 'NOT under'} 1 second (median)")

# ---- report
out = Path(args.out)
out.mkdir(parents=True, exist_ok=True)
with open(out / "duckdb_synthetic_runs.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["source", "run", "seconds"])
    for label, runs in results.items():
        for i, s in enumerate(runs, 1):
            w.writerow([label, i, round(s, 5)])
md = ["# DuckDB Performance Benchmark (synthetic data)", "",
      "> **The dataset used is SYNTHETIC** (5 million generated AWS EC2 records and 5 million generated Azure VM "
      "records, 10 million rows). The original Parquet file was only read, never modified.", "",
      "## Environment", "", "| Item | Value |", "|---|---|"] + [f"| {k} | {v} |" for k, v in env.items()]
md += ["", "## Load", "", f"- File: `{pq.name}`; table `{args.table}`: **{rows:,} rows** "
       f"(expected {args.expect_rows:,}): **{'all records loaded' if ok else 'ROW COUNT MISMATCH'}**; loaded in {load_s:.1f} s",
       "", "## Query", "", "```sql", QUERY.format(src=args.table) + ";", "```", "",
       "## Execution times", "", "| Source | First run (s) | Later runs: min | median | max |", "|---|---:|---:|---:|---:|"]
for label, runs in results.items():
    rest = runs[1:] or runs
    md.append(f"| {label} | {runs[0]:.4f} | {min(rest):.4f} | {statistics.median(rest):.4f} | {max(rest):.4f} |")
md += ["", "## Query result", "", "| BillingMonth | TotalEffectiveCost |", "|---|---:|"]
md += [f"| {str(m)[:10]} | {float(c):,.2f} |" for m, c in last]
md += ["", "## Notes", "", "- DuckDB has no separate cold-cache mode; the first run may be slower because the file is not yet in the OS cache.",
       f"- Measured on one laptop ({env['CPU']}, {env['Logical CPU cores']} logical cores)."]
(out / "duckdb_synthetic_report.md").write_text("\n".join(md), encoding="utf-8")
(out / "duckdb_synthetic_output.txt").write_text("\n".join(LOG), encoding="utf-8")
say(f"\nReport: {out / 'duckdb_synthetic_report.md'}")
con.close()