"""Member 4 - SQL demo for the review: one command, clear sections.

Runs the cost queries against the AWS + Azure unified view, the data checks, and shows the
benchmark and optimization results saved earlier.

Usage:
    python finopsflow/olap/demo.py              # runs straight through
    python finopsflow/olap/demo.py --pause      # waits for Enter between sections (for presenting)
    python finopsflow/olap/demo.py --table focus_unified --scale-table focus_full
"""
import argparse
import csv
import re
import statistics
import subprocess
import sys
import time
from pathlib import Path

import duckdb
import pandas as pd

HERE = Path(__file__).parent
pd.set_option("display.width", 220)
pd.set_option("display.max_columns", 30)

ap = argparse.ArgumentParser()
ap.add_argument("--db", default="finopsflow.duckdb")
ap.add_argument("--table", default="focus_unified", help="AWS + Azure view used for the main demo")
ap.add_argument("--scale-table", default="focus_full", help="large table used for the live timing section")
ap.add_argument("--sql", default=str(HERE / "sql" / "cost_analysis_queries.sql"))
ap.add_argument("--results", default=str(HERE / "results"))
ap.add_argument("--ch-results", default=str(HERE / "results_clickhouse"))
ap.add_argument("--duck-results", default=str(HERE / "results_synthetic_duckdb"))
ap.add_argument("--pause", action="store_true")
args = ap.parse_args()

if not Path(args.db).exists():
    sys.exit(f"Database not found: {args.db}. Load the data first (see README).")
con = duckdb.connect(args.db, read_only=True)
tables = {r[0] for r in con.execute("SHOW TABLES").fetchall()}  # tables and views in the main schema

text = Path(args.sql).read_text(encoding="utf-8")
parts = re.split(r"^-- name:\s*(\S+)\s*$", text, flags=re.MULTILINE)[1:]
QUERIES = {n: q.strip().rstrip(";") for n, q in zip(parts[0::2], parts[1::2])}


def section(title, note):
    print("\n" + "=" * 90)
    print(title)
    print("-" * 90)
    print(note + "\n")


def nxt():
    if args.pause:
        input("\n[Enter] for the next section ... ")


def shorten(df, width=58):
    """Cut long text (resource ids) so each row fits on screen."""
    cut = lambda v: ("..." + v[-(width - 3):]) if isinstance(v, str) and len(v) > width else v
    for c in df.columns:
        df[c] = df[c].map(cut)
    return df


def run(name, table, rows=10):
    sql = QUERIES[name].replace("target_table", table)
    df = con.execute(sql).df().head(rows)
    print(shorten(df).to_string(index=False))


if args.table not in tables:
    sys.exit(f"{args.table} not found. Run create_billing_tables.py first.")

# 1 ---------------------------------------------------------------------------------------
section("1. The data", "Every billing table in DuckDB, loaded from the AWS and Azure files and the FOCUS sample.")
rows = []
for t in sorted(tables):
    if t.startswith("v_") or t == "focus_bench":
        continue
    rows.append((t, con.execute(f'SELECT COUNT(*) FROM "{t}"').fetchone()[0]))
print(pd.DataFrame(rows, columns=["table", "rows"]).to_string(index=False))
nxt()

# 2 ---------------------------------------------------------------------------------------
section("2. Total spend and provider comparison",
        f"Everything below uses '{args.table}': AWS and Azure data in one common FOCUS layout.")
run("total_cloud_expenditure", args.table)
print()
run("provider_comparison", args.table)
nxt()

# 3 ---------------------------------------------------------------------------------------
section("3. Monthly cost", "Cost per month, and per month and provider (EffectiveCost).")
run("monthly_cost_aggregation", args.table)
print()
run("monthly_cost_by_provider", args.table)
nxt()

# 4 ---------------------------------------------------------------------------------------
section("4. Service, region and resource", "Where the money goes: top 10 in each view.")
print("Service-wise:")
run("service_wise_cost_top15", args.table)
print("\nRegion-wise:")
run("region_wise_cost_top15", args.table)
print("\nResource-wise (resource ids compared without letter case):")
run("resource_wise_cost_top15", args.table)
nxt()

# 5 ---------------------------------------------------------------------------------------
section("5. Data checks", "Eight consistency checks: monthly and provider totals must add up to the grand total.")
r = subprocess.run([sys.executable, str(HERE / "test_monthly_aggregations.py"), "--db", args.db,
                    "--table", args.table], capture_output=True, text=True)
print("\n".join(l for l in r.stdout.splitlines() if l.startswith("[") or "checks passed" in l))
nxt()

# 6 ---------------------------------------------------------------------------------------
if args.scale_table in tables:
    n = con.execute(f"SELECT COUNT(*) FROM {args.scale_table}").fetchone()[0]
    section(f"6. Speed on {n:,} rows (live)", f"The same queries on the large '{args.scale_table}' table, timed now.")
    print(f"{'query':<30}{'seconds':>10}")
    for name in QUERIES:
        sql = QUERIES[name].replace("target_table", args.scale_table)
        con.execute(sql).fetchall()  # warm-up
        t0 = time.perf_counter()
        con.execute(sql).fetchall()
        print(f"{name:<30}{time.perf_counter() - t0:>10.3f}")
    nxt()

# 7 ---------------------------------------------------------------------------------------
res = Path(args.results)
section("7. Benchmark on 10,000,000 rows (saved results)",
        "Median of 5 runs per query. The table is built from the FOCUS sample plus a random sample; "
        "machine details are in results/benchmark_report.md.")
f = res / "benchmark_results.csv"
if f.exists():
    with open(f, encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    print(f"{'query':<30}{'rows':>6}{'median s':>10}")
    for r_ in rows:
        print(f"{r_['query']:<30}{r_['result_rows']:>6}{float(r_['median_s']):>10.3f}")
    under = sum(1 for r_ in rows if float(r_["median_s"]) < 1)
    print(f"\n{under} of {len(rows)} queries under 1 second (the specification's target is stated for ClickHouse; this is DuckDB).")
else:
    print("benchmark_results.csv not found. Run performance_benchmark.py first.")

f = res / "optimization_report.md"
if f.exists():
    print("\nResource-wise query optimization (10M rows):")
    for line in f.read_text(encoding="utf-8").splitlines():
        if line.startswith("|") and not line.startswith("|---"):
            print("  " + line)
nxt()

# 8 ---------------------------------------------------------------------------------------
section("8. Required benchmark: synthetic 10,000,000-row dataset (ClickHouse and DuckDB)",
        "SYNTHETIC data: 5M AWS EC2 + 5M Azure VM records. Same file, same query: SUM(EffectiveCost) grouped by month. "
        "Server-reported times in seconds.")
table_rows = []
f_ch = Path(args.ch_results) / "clickhouse_benchmark_runs.csv"
f_dk = Path(args.duck_results) / "duckdb_synthetic_runs.csv"
if f_ch.exists():
    with open(f_ch, encoding="utf-8") as fh:
        runs = [float(r["server_s"]) for r in csv.DictReader(fh)]
    rest = runs[1:] or runs
    table_rows.append(("ClickHouse (WSL2, MergeTree)", runs[0], statistics.median(rest), min(rest), max(rest)))
if f_dk.exists():
    with open(f_dk, encoding="utf-8") as fh:
        data = list(csv.DictReader(fh))
    for label in ("table", "parquet file"):
        vals = [float(r["seconds"]) for r in data if r["source"] == label]
        if vals:
            rest = vals[1:] or vals
            table_rows.append((f"DuckDB ({label})", vals[0], statistics.median(rest), min(rest), max(rest)))
if table_rows:
    print(f"{'engine':<32}{'first run':>11}{'warm median':>13}{'warm min':>10}{'warm max':>10}")
    for name, first, med, lo, hi in table_rows:
        print(f"{name:<32}{first:>11.3f}{med:>13.3f}{lo:>10.3f}{hi:>10.3f}")
    print("\nEvery median and first run is under 1 second (row counts and schemas are in each report)."
          if all(m < 1 and f < 1 for _, f, m, _, _ in table_rows) else
          "\nAt least one first run or median is not under 1 second; see the reports.")
    print("Caveats: ClickHouse ran inside WSL2 (about 3.7 GB RAM visible), DuckDB natively on Windows; "
          "the first run is not a fully cold run; one laptop; synthetic data in a single month.")
else:
    print("No synthetic benchmark results found. Run clickhouse_benchmark.py and duckdb_synthetic_benchmark.py first.")

con.close()
print("\nEnd of demo.")