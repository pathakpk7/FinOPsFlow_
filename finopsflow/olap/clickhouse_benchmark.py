"""Member 4 - ClickHouse benchmark on the 10-million-row SYNTHETIC AWS + Azure FOCUS dataset.

Run this on the machine where the ClickHouse server runs (for Windows: inside WSL, using python3).
It only uses the Python standard library and talks to ClickHouse over its HTTP interface (port 8123).

What it does
  1. Connects and records the ClickHouse version and the relevant settings.
  2. Creates the table (MergeTree) from the Parquet file and checks that all rows were loaded.
  3. Runs the required query (SUM(EffectiveCost) grouped by month) several times:
       run 1  = "cold": ClickHouse caches are dropped first (and the OS page cache, with --drop-os-cache)
       runs 2+ = "warm"
  4. Writes a report (Markdown), the raw results (CSV) and the full console output.

The Parquet file is only read, never modified. The data is synthetic and the report says so.

Usage (see the instructions for the one-time setup):
    python3 clickhouse_benchmark.py --parquet aws_azure_focus_aligned_10m.parquet
    python3 clickhouse_benchmark.py --parquet aws_azure_focus_aligned_10m.parquet --drop-os-cache --runs 10
"""
import argparse
import csv
import json
import os
import platform
import statistics
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("--url", default="http://localhost:8123", help="ClickHouse HTTP interface")
ap.add_argument("--user", default="default")
ap.add_argument("--password", default="")
ap.add_argument("--parquet", required=True,
                help="Parquet file name as ClickHouse's file() sees it (relative to the server's user_files folder)")
ap.add_argument("--table", default="finopsflow_billing")
ap.add_argument("--expect-rows", type=int, default=10_000_000)
ap.add_argument("--runs", type=int, default=10, help="total runs: 1 cold + (runs-1) warm")
ap.add_argument("--order-by", default="tuple()", help="MergeTree ORDER BY expression (default: no sorting key)")
ap.add_argument("--rebuild", action="store_true", help="drop and recreate the table")
ap.add_argument("--drop-os-cache", action="store_true",
                help="also drop the Linux page cache before the cold run (needs sudo)")
ap.add_argument("--out", default="results_clickhouse")
args = ap.parse_args()

LOG = []


def say(text=""):
    print(text, flush=True)
    LOG.append(text)


def ch(query, expect_json=False):
    """Send one query over HTTP. Returns (parsed_json_or_text, wall_seconds)."""
    if expect_json:
        query = query.rstrip().rstrip(";") + " FORMAT JSON"
    req = urllib.request.Request(args.url + "/", data=query.encode("utf-8"), method="POST")
    req.add_header("X-ClickHouse-User", args.user)
    if args.password:
        req.add_header("X-ClickHouse-Key", args.password)
    t0 = time.perf_counter()
    try:
        with urllib.request.urlopen(req, timeout=3600) as r:
            body = r.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        raise RuntimeError(e.read().decode("utf-8", "replace").strip())
    except urllib.error.URLError as e:
        sys.exit(f"Cannot reach ClickHouse at {args.url}: {e.reason}\n"
                 "Is the server running? (./clickhouse server, in another terminal)")
    wall = time.perf_counter() - t0
    return (json.loads(body) if expect_json else body.strip()), wall


def scalar(query):
    return ch(query, expect_json=True)[0]["data"][0]


def cpu_name():
    try:
        with open("/proc/cpuinfo", encoding="utf-8") as f:
            for line in f:
                if line.lower().startswith("model name"):
                    return line.split(":", 1)[1].strip()
    except OSError:
        pass
    return platform.processor() or platform.machine()


def ram_gb():
    try:
        with open("/proc/meminfo", encoding="utf-8") as f:
            for line in f:
                if line.startswith("MemTotal"):
                    return round(int(line.split()[1]) / 1024 / 1024, 1)
    except OSError:
        pass
    return "n/a"


# ---------------------------------------------------------------- 1. connection and configuration
say("=" * 78)
say("ClickHouse benchmark (SYNTHETIC dataset)")
say("=" * 78)
version = ch("SELECT version() FORMAT TSVRaw")[0]
say(f"ClickHouse server version: {version}")

wanted = ["max_threads", "max_memory_usage", "use_query_cache", "use_uncompressed_cache", "max_block_size"]
settings = {}
for row in ch("SELECT name, value FROM system.settings WHERE name IN "
              "(" + ",".join(f"'{w}'" for w in wanted) + ")", expect_json=True)[0]["data"]:
    settings[row["name"]] = row["value"]
for k in wanted:
    say(f"  {k} = {settings.get(k, 'n/a')}")

env = {
    "Date": datetime.now().strftime("%Y-%m-%d %H:%M"),
    "ClickHouse version": version,
    "OS (where the server runs)": f"{platform.system()} {platform.release()}",
    "CPU": cpu_name(),
    "Logical CPU cores": os.cpu_count(),
    "RAM visible to this machine / WSL (GB)": ram_gb(),
    "Python": platform.python_version(),
    "max_threads": settings.get("max_threads", "n/a"),
    "max_memory_usage": settings.get("max_memory_usage", "n/a"),
    "query cache": "enabled" if settings.get("use_query_cache") == "1" else "disabled (use_query_cache=0)",
}
say(f"  CPU: {env['CPU']} ({env['Logical CPU cores']} logical cores), RAM: {env['RAM visible to this machine / WSL (GB)']} GB")

# ---------------------------------------------------------------- 2. load
T = args.table
exists = scalar(f"EXISTS TABLE {T}")["result"] == 1
load_wall = None
if exists and not args.rebuild:
    say(f"\nTable {T} already exists; reusing it (use --rebuild to recreate).")
else:
    say(f"\nLoading {args.parquet} into {T} (MergeTree, ORDER BY {args.order_by}) ...")
    ch(f"DROP TABLE IF EXISTS {T}")
    extra = "SETTINGS allow_nullable_key = 1" if args.order_by.strip() != "tuple()" else ""
    try:
        _, load_wall = ch(f"CREATE TABLE {T} ENGINE = MergeTree ORDER BY {args.order_by} {extra} "
                          f"AS SELECT * FROM file('{args.parquet}', Parquet)")
    except RuntimeError as e:
        sys.exit(f"Load failed:\n{e}\n\nIf the message says the file is not inside user_files_path, copy the "
                 "Parquet file into that folder (copy, do not move) and pass its name with --parquet.")
    say(f"  loaded in {load_wall:.1f} s")

# ---------------------------------------------------------------- 3. load evidence
loaded = int(scalar(f"SELECT count() AS n FROM {T}")["n"])
ok_rows = loaded == args.expect_rows
say(f"\nRows in {T}: {loaded:,}  (expected {args.expect_rows:,}) -> {'ALL RECORDS LOADED' if ok_rows else 'ROW COUNT MISMATCH'}")
try:
    source_rows = int(scalar(f"SELECT count() AS n FROM file('{args.parquet}', Parquet)")["n"])
    say(f"Rows in the source Parquet file: {source_rows:,} -> {'matches' if source_rows == loaded else 'DIFFERS'}")
except RuntimeError:
    source_rows = None
    say("(source file not readable from the server now; row check against the file skipped)")

ddl = ch(f"SHOW CREATE TABLE {T} FORMAT TSVRaw")[0]
say("\nTable schema (SHOW CREATE TABLE):")
say(ddl)
part = scalar(f"SELECT sum(rows) AS rows, count() AS parts, sum(data_compressed_bytes) AS compressed, "
              f"sum(data_uncompressed_bytes) AS uncompressed FROM system.parts "
              f"WHERE active AND table = '{T}' AND database = currentDatabase()")
say(f"\nStorage: {int(part['rows']):,} rows in {part['parts']} part(s), "
    f"{int(part['compressed']) / 1048576:,.1f} MB compressed, {int(part['uncompressed']) / 1048576:,.1f} MB uncompressed")

# ---------------------------------------------------------------- 4. benchmark
QUERY = f"""SELECT
    toStartOfMonth(BillingPeriodStart) AS BillingMonth,
    SUM(EffectiveCost) AS TotalEffectiveCost
FROM {T}
GROUP BY BillingMonth
ORDER BY BillingMonth"""
say("\nBenchmark query:")
say(QUERY + ";")

for stmt in ("SYSTEM DROP MARK CACHE", "SYSTEM DROP UNCOMPRESSED CACHE", "SYSTEM DROP QUERY CACHE"):
    try:
        ch(stmt)
    except RuntimeError:
        pass
os_cache_dropped = False
if args.drop_os_cache:
    r = subprocess.run(["sudo", "sh", "-c", "sync; echo 3 > /proc/sys/vm/drop_caches"])
    os_cache_dropped = r.returncode == 0
    say("OS page cache dropped before run 1." if os_cache_dropped else "WARNING: could not drop the OS page cache.")
cold_label = ("cold (ClickHouse caches and OS page cache dropped)" if os_cache_dropped
              else "first run (ClickHouse caches dropped; OS page cache NOT dropped)")

runs = []
result_rows = []
say(f"\n{'run':<5}{'type':<8}{'server s':>10}{'wall s':>9}{'rows read':>14}{'MB read':>9}")
for i in range(1, args.runs + 1):
    res, wall = ch(QUERY, expect_json=True)
    st = res["statistics"]
    kind = "cold" if i == 1 else "warm"
    runs.append({"run": i, "type": kind, "server_s": float(st["elapsed"]), "wall_s": wall,
                 "rows_read": int(st["rows_read"]), "bytes_read": int(st["bytes_read"])})
    result_rows = res["data"]
    say(f"{i:<5}{kind:<8}{st['elapsed']:>10.4f}{wall:>9.4f}{int(st['rows_read']):>14,}{int(st['bytes_read']) / 1048576:>9.1f}")

say("\nQuery result (monthly EffectiveCost):")
say(f"{'BillingMonth':<16}{'TotalEffectiveCost':>22}")
for r in result_rows:
    say(f"{str(r['BillingMonth']):<16}{float(r['TotalEffectiveCost']):>22,.2f}")

# ---------------------------------------------------------------- 5. verdict
cold = runs[0]["server_s"]
warm = [r["server_s"] for r in runs[1:]] or [cold]
warm_med = statistics.median(warm)
target = 1.0
say("\nSummary (server-reported execution time):")
say(f"  cold / first run : {cold:.4f} s -> {'under' if cold < target else 'NOT under'} 1 second")
say(f"  warm runs        : min {min(warm):.4f}, median {warm_med:.4f}, max {max(warm):.4f} s "
    f"-> median {'under' if warm_med < target else 'NOT under'} 1 second")
say(f"  all {loaded:,} rows scanned: {'yes' if runs[0]['rows_read'] == loaded else 'rows read = ' + format(runs[0]['rows_read'], ',')}")

# ---------------------------------------------------------------- 6. report
out = Path(args.out)
out.mkdir(parents=True, exist_ok=True)
with open(out / "clickhouse_benchmark_runs.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(runs[0].keys()))
    w.writeheader()
    for r in runs:
        w.writerow({k: (round(v, 5) if isinstance(v, float) else v) for k, v in r.items()})

md = ["# ClickHouse Performance Benchmark (synthetic data)", "",
      "> **The dataset used is SYNTHETIC.** It contains 5 million generated AWS EC2 records and 5 million generated "
      "Azure VM records (10 million rows, 24 unified FOCUS columns). It is not real billing data. "
      "The original Parquet file was only read, never modified.", "",
      "## Environment and configuration", "", "| Item | Value |", "|---|---|"]
md += [f"| {k} | {v} |" for k, v in env.items()]
md += ["", "## 1. Load confirmation", "",
       f"- Source file: `{args.parquet}`" + (f" ({source_rows:,} rows)" if source_rows is not None else ""),
       f"- Table `{T}`: **{loaded:,} rows** (expected {args.expect_rows:,}): "
       f"**{'all records loaded' if ok_rows else 'ROW COUNT MISMATCH'}**",
       f"- Engine: MergeTree, ORDER BY `{args.order_by}`" + (f", loaded in {load_wall:.1f} s" if load_wall else ""),
       f"- Storage: {int(part['compressed']) / 1048576:,.1f} MB compressed, "
       f"{int(part['uncompressed']) / 1048576:,.1f} MB uncompressed, {part['parts']} part(s)", "",
       "## 2. Table schema", "", "```sql", ddl, "```", "",
       "## 3. Benchmark query", "", "```sql", QUERY + ";", "```", "",
       "## 4. Execution times", "",
       f"Run 1 is the {cold_label}. Runs 2 to {args.runs} are warm (data already in the OS page cache and "
       "ClickHouse caches). Times are the server-reported execution time; wall time includes the HTTP round trip.", "",
       "| Run | Type | Server time (s) | Wall time (s) | Rows read | MB read |", "|---:|---|---:|---:|---:|---:|"]
for r in runs:
    md.append(f"| {r['run']} | {r['type']} | {r['server_s']:.4f} | {r['wall_s']:.4f} | "
              f"{r['rows_read']:,} | {r['bytes_read'] / 1048576:.1f} |")
md += ["", f"- Cold / first run: **{cold:.4f} s**",
       f"- Warm runs: min {min(warm):.4f} s, median **{warm_med:.4f} s**, max {max(warm):.4f} s", "",
       "## 5. Query result (monthly EffectiveCost)", "", "| BillingMonth | TotalEffectiveCost |", "|---|---:|"]
for r in result_rows:
    md.append(f"| {r['BillingMonth']} | {float(r['TotalEffectiveCost']):,.2f} |")
md += ["", "## 6. Target (under 1 second over 10 million rows)", "",
       f"- Cold / first run: **{'target achieved' if cold < target else 'target NOT achieved'}** ({cold:.4f} s)",
       f"- Warm median: **{'target achieved' if warm_med < target else 'target NOT achieved'}** ({warm_med:.4f} s)", "",
       "## 7. Notes and limitations", "",
       "- Synthetic dataset; results show the engine's speed on this data, not on real billing data.",
       f"- Measured on one machine ({env['CPU']}, {env['Logical CPU cores']} logical cores, "
       f"{env['RAM visible to this machine / WSL (GB)']} GB RAM visible). "
       "If the server runs in WSL2, it runs in a virtual machine on Windows, so absolute numbers can differ from native Linux.",
       "- Cold-cache status: " + cold_label + ".",
       "- ClickHouse query cache: " + env["query cache"] + ", so repeated runs execute the query again.",
       "- No sorting key was used (ORDER BY tuple()) unless stated above; a sorting key or a materialized view can make this query faster."]
(out / "clickhouse_benchmark_report.md").write_text("\n".join(md), encoding="utf-8")
(out / "clickhouse_benchmark_output.txt").write_text("\n".join(LOG), encoding="utf-8")
say(f"\nReport: {out / 'clickhouse_benchmark_report.md'}")
say(f"Runs:   {out / 'clickhouse_benchmark_runs.csv'}")
say(f"Output: {out / 'clickhouse_benchmark_output.txt'}")