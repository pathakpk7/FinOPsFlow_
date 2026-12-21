"""Member 4 - 19 Dec: DuckDB performance benchmark on a 10-million-row FOCUS table.

What it does
  1. Builds a benchmark table with the requested number of rows from an existing FOCUS
     table (by repeating its rows if the source is smaller than the target).
  2. Runs every query in sql/cost_analysis_queries.sql several times and records timings.
  3. Writes a Markdown report and a CSV of results, including the machine details.

Usage
    python finopsflow/olap/performance_benchmark.py
    python finopsflow/olap/performance_benchmark.py --rows 10000000 --runs 5
    python finopsflow/olap/performance_benchmark.py --rebuild      # recreate the table
    python finopsflow/olap/performance_benchmark.py --drop         # delete the table afterwards

Notes
  - Only the columns used by the queries are copied into the benchmark table.
  - When the source has fewer rows than the target, the source is repeated in full as many
    times as fits, and the remainder is filled with a random sample of the source (fixed seed).
    This keeps the mix of providers, months, services and regions the same as the source.
    The number of distinct services / resources / regions stays the same as in the source.
"""
import argparse
import csv
import ctypes
import os
import platform
import re
import statistics
import sys
import time
from datetime import datetime
from pathlib import Path

import duckdb

COLUMNS = [
    "ProviderName", "ServiceName", "ServiceCategory", "ResourceId", "ResourceName",
    "ResourceType", "RegionName", "ChargePeriodStart", "EffectiveCost", "BilledCost",
    "ListCost", "ContractedCost",
]
TARGET_SECONDS = 1.0  # the project specification's target (stated for ClickHouse)


def total_ram_gb():
    try:
        import psutil
        return round(psutil.virtual_memory().total / 1024**3, 1)
    except Exception:
        pass
    try:
        if os.name == "nt":
            class MEM(ctypes.Structure):
                _fields_ = [("dwLength", ctypes.c_ulong), ("dwMemoryLoad", ctypes.c_ulong),
                            ("ullTotalPhys", ctypes.c_ulonglong), ("ullAvailPhys", ctypes.c_ulonglong),
                            ("ullTotalPageFile", ctypes.c_ulonglong), ("ullAvailPageFile", ctypes.c_ulonglong),
                            ("ullTotalVirtual", ctypes.c_ulonglong), ("ullAvailVirtual", ctypes.c_ulonglong),
                            ("sullAvailExtendedVirtual", ctypes.c_ulonglong)]
            m = MEM()
            m.dwLength = ctypes.sizeof(MEM)
            ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m))
            return round(m.ullTotalPhys / 1024**3, 1)
        return round(os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / 1024**3, 1)
    except Exception:
        return "n/a"


def os_description():
    """OS name. Python's platform module reports Windows 11 as 'Windows 10', so read the build number."""
    if platform.system() == "Windows":
        try:
            import winreg
            key = winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"SOFTWARE\Microsoft\Windows NT\CurrentVersion")
            product = str(winreg.QueryValueEx(key, "ProductName")[0])
            build = int(winreg.QueryValueEx(key, "CurrentBuildNumber")[0])
            if build >= 22000:
                product = product.replace("Windows 10", "Windows 11")
            return f"{product} (build {build})"
        except Exception:
            pass
    return f"{platform.system()} {platform.release()} ({platform.version()})"


def cpu_description():
    """CPU model name (platform.processor() only gives a family/model number on Windows)."""
    if platform.system() == "Windows":
        try:
            import winreg
            key = winreg.OpenKey(winreg.HKEY_LOCAL_MACHINE, r"HARDWARE\DESCRIPTION\System\CentralProcessor\0")
            return str(winreg.QueryValueEx(key, "ProcessorNameString")[0]).strip()
        except Exception:
            pass
    else:
        try:
            with open("/proc/cpuinfo", encoding="utf-8") as f:
                for line in f:
                    if line.lower().startswith("model name"):
                        return line.split(":", 1)[1].strip()
        except Exception:
            pass
    return platform.processor() or platform.machine()


def physical_cores():
    try:
        import psutil
        return psutil.cpu_count(logical=False) or "n/a"
    except Exception:
        return "n/a"


def load_queries(sql_path: Path):
    text = sql_path.read_text(encoding="utf-8")
    parts = re.split(r"^-- name:\s*(\S+)\s*$", text, flags=re.MULTILINE)[1:]
    return list(zip(parts[0::2], parts[1::2]))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default="finopsflow.duckdb")
    ap.add_argument("--source-table", default="focus_full")
    ap.add_argument("--bench-table", default="focus_bench")
    ap.add_argument("--rows", type=int, default=10_000_000)
    ap.add_argument("--runs", type=int, default=5, help="timed runs per query (after 1 warm-up)")
    ap.add_argument("--sql", default=str(Path(__file__).parent / "sql" / "cost_analysis_queries.sql"))
    ap.add_argument("--out", default=str(Path(__file__).parent / "results"))
    ap.add_argument("--threads", type=int, default=None, help="limit DuckDB threads")
    ap.add_argument("--rebuild", action="store_true", help="recreate the benchmark table")
    ap.add_argument("--drop", action="store_true", help="drop the benchmark table at the end")
    args = ap.parse_args()

    if not Path(args.db).exists():
        sys.exit(f"Database not found: {args.db}")
    con = duckdb.connect(args.db)
    if args.threads:
        con.execute(f"SET threads = {args.threads}")

    # ---- 1. Build the benchmark table ----
    exists = con.execute(
        "SELECT COUNT(*) FROM information_schema.tables WHERE table_name = ?", [args.bench_table]
    ).fetchone()[0]
    if exists and not args.rebuild:
        n = con.execute(f"SELECT COUNT(*) FROM {args.bench_table}").fetchone()[0]
        if n != args.rows:
            print(f"Existing {args.bench_table} has {n:,} rows, not {args.rows:,}; rebuilding.")
            exists = 0
    build_secs = None
    if not exists or args.rebuild:
        try:
            src_rows = con.execute(f"SELECT COUNT(*) FROM {args.source_table}").fetchone()[0]
        except duckdb.Error as e:
            sys.exit(f"Cannot read source table {args.source_table}: {e}")
        cols = ", ".join(COLUMNS)
        full = args.rows // src_rows            # complete copies of the source
        rem = args.rows - full * src_rows       # remainder, filled by a random sample
        print(f"Building {args.bench_table}: {args.rows:,} rows from {args.source_table} "
              f"({src_rows:,} rows: {full} full copies + {rem:,} sampled rows) ...", flush=True)
        t0 = time.perf_counter()
        con.execute(f"DROP TABLE IF EXISTS {args.bench_table}")
        parts = []
        if full > 0:
            parts.append(f"SELECT {cols} FROM {args.source_table}, range({full}) r(i)")
        if rem > 0:
            parts.append(f"SELECT * FROM (SELECT {cols} FROM {args.source_table}) "
                         f"USING SAMPLE reservoir({rem} ROWS) REPEATABLE (42)")
        con.execute(f"CREATE TABLE {args.bench_table} AS " + " UNION ALL ".join(parts))
        build_secs = time.perf_counter() - t0
        print(f"   built in {build_secs:.1f}s")
    rows = con.execute(f"SELECT COUNT(*) FROM {args.bench_table}").fetchone()[0]

    def composition(table):
        return con.execute(f"""
            SELECT COUNT(DISTINCT ProviderName), COUNT(DISTINCT DATE_TRUNC('month', ChargePeriodStart)),
                   COUNT(DISTINCT ServiceName), COUNT(DISTINCT RegionName), COUNT(DISTINCT ResourceId)
            FROM {table}""").fetchone()
    labels = ["providers", "months", "services", "regions", "resources"]
    comp_src, comp_bench = composition(args.source_table), composition(args.bench_table)
    print("\nTable composition (distinct values):")
    print(f"  {'':<12}" + "".join(f"{l:>11}" for l in labels))
    print(f"  {'source':<12}" + "".join(f"{v:>11,}" for v in comp_src))
    print(f"  {'benchmark':<12}" + "".join(f"{v:>11,}" for v in comp_bench))
    if comp_src != comp_bench:
        print("  WARNING: the benchmark table does not contain every provider / month / service / "
              "region / resource of the source. Rebuild with --rebuild before trusting the timings.")

    # ---- 2. Environment ----
    env = {
        "Date": datetime.now().strftime("%Y-%m-%d %H:%M"),
        "OS": os_description(),
        "CPU": cpu_description(),
        "Physical CPU cores": physical_cores(),
        "Logical CPU cores": os.cpu_count(),
        "RAM (GB)": total_ram_gb(),
        "Python": platform.python_version(),
        "DuckDB version": duckdb.__version__,
        "DuckDB threads": con.execute("SELECT current_setting('threads')").fetchone()[0],
        "DuckDB memory limit": con.execute("SELECT current_setting('memory_limit')").fetchone()[0],
        "Database file": f"{args.db} ({Path(args.db).stat().st_size / 1024**3:.2f} GB)",
        "Benchmark table": f"{args.bench_table}, {rows:,} rows, {len(COLUMNS)} columns",
        "Source table": args.source_table,
    }

    # ---- 3. Run the queries ----
    queries = load_queries(Path(args.sql))
    results = []
    failed = []
    print(f"\nRunning {len(queries)} queries x ({args.runs} timed runs + 1 warm-up) on {rows:,} rows\n")
    print(f"{'Query':<30}{'Rows':>6}{'Min s':>9}{'Median s':>10}{'Max s':>9}  Target <1s")
    for name, sql in queries:
        sql = sql.strip().rstrip(";").replace("target_table", args.bench_table)
        try:
            con.execute(sql).fetchall()  # warm-up run (not timed)
            times, nrows = [], 0
            for _ in range(args.runs):
                t0 = time.perf_counter()
                nrows = len(con.execute(sql).fetchall())
                times.append(time.perf_counter() - t0)
        except duckdb.Error as e:
            print(f"{name:<30} ERROR: {str(e).splitlines()[0]}")
            failed.append((name, str(e).splitlines()[0]))
            continue
        med = statistics.median(times)
        results.append({"query": name, "result_rows": nrows, "runs": args.runs,
                        "min_s": min(times), "median_s": med, "mean_s": statistics.mean(times),
                        "max_s": max(times), "sql": " ".join(sql.split())})
        print(f"{name:<30}{nrows:>6}{min(times):>9.3f}{med:>10.3f}{max(times):>9.3f}  "
              f"{'yes' if med < TARGET_SECONDS else 'NO'}")

    # ---- 4. Write the report ----
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    with open(out / "benchmark_results.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(results[0].keys()))
        w.writeheader()
        for r in results:
            w.writerow({k: (round(v, 4) if isinstance(v, float) else v) for k, v in r.items()})

    meds = [r["median_s"] for r in results]
    md = ["# DuckDB Performance Benchmark", "",
          f"Benchmark of the FinOpsFlow cost analysis queries on a {rows:,}-row FOCUS table.", "",
          "## Environment", "", "| Item | Value |", "|---|---|"]
    md += [f"| {k} | {v} |" for k, v in env.items()]
    md += ["", "## Method", "",
           f"- Table `{args.bench_table}` built from `{args.source_table}` "
           f"({'built in %.1f s' % build_secs if build_secs else 'reused from an earlier run'}).",
           "- Only the columns the queries use were copied: " + ", ".join(COLUMNS) + ".",
           "- If the source had fewer rows than the target, the source was repeated in full as many "
           "times as fits and the remainder was filled with a random sample of the source (fixed seed 42), "
           "so the provider, month, service and region mix matches the source. "
           "Distinct values per column are therefore the same as in the source data.",
           "- Distinct values: " + ", ".join(f"{l} {v:,} (source {a:,})" for l, v, a in zip(labels, comp_bench, comp_src)) + ".",
           f"- Each query ran once as a warm-up (not timed), then {args.runs} timed runs. "
           "Time covers executing the query and fetching all result rows (`time.perf_counter`).",
           f"- Reference target from the project specification: under {TARGET_SECONDS:.0f} second "
           "(stated for ClickHouse; this report measures DuckDB).", "",
           "## Results", "",
           "| Query | Result rows | Min (s) | Median (s) | Mean (s) | Max (s) | Median under 1 s |",
           "|---|---:|---:|---:|---:|---:|:---:|"]
    for r in results:
        md.append(f"| {r['query']} | {r['result_rows']} | {r['min_s']:.3f} | {r['median_s']:.3f} | "
                  f"{r['mean_s']:.3f} | {r['max_s']:.3f} | {'Yes' if r['median_s'] < TARGET_SECONDS else 'No'} |")
    under = sum(1 for m in meds if m < TARGET_SECONDS)
    total_q = len(results) + len(failed)
    if failed:
        md += ["", "**INCOMPLETE RUN: these queries failed and are not in the table above:**", ""]
        md += [f"- `{n}`: {msg}" for n, msg in failed]
    md += ["", f"**Summary:** {under} of {total_q} queries had a median under {TARGET_SECONDS:.0f} s "
               f"(fastest {min(meds):.3f} s, slowest {max(meds):.3f} s, "
               f"total of medians {sum(meds):.3f} s).", "", "## Query details", ""]
    for r in results:
        md += [f"**{r['query']}**", "", "```sql", r["sql"], "```", ""]
    (out / "benchmark_report.md").write_text("\n".join(md), encoding="utf-8")

    total_q = len(results) + len(failed)
    print(f"\n{under}/{total_q} queries under {TARGET_SECONDS:.0f} s (median).")
    if failed:
        print(f"WARNING: {len(failed)} query(ies) FAILED ({', '.join(n for n, _ in failed)}). "
              "This is not a complete result; do not commit this report.")
    print(f"Report: {out / 'benchmark_report.md'}")
    print(f"CSV:    {out / 'benchmark_results.csv'}")

    if args.drop:
        con.execute(f"DROP TABLE IF EXISTS {args.bench_table}")
        print(f"Dropped {args.bench_table}")
    con.close()


if __name__ == "__main__":
    main()