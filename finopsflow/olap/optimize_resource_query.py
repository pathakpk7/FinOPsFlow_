"""Member 4 - 20 Dec: compare ways of speeding up the resource-wise cost query.

Variants (all return the top 15 resources by EffectiveCost):
  A  original          GROUP BY ResourceId, ResourceName, ResourceType, ProviderName
  B  single key        GROUP BY ResourceId only; the other columns via ANY_VALUE
  C  top-N then join   find the top 15 ResourceIds first, then fetch their names
  D  summary table     query a pre-aggregated per-resource table (build time reported separately)

Each variant is timed (1 warm-up + N runs).
Variant A groups by four columns, so a resource whose name/type is NULL on some lines and filled in
on others is split into two rows and its cost is understated. Variants B, C and D group by ResourceId
only, which gives one row (and the full cost) per resource. B, C and D must agree with each other;
the script reports how many of A's top 15 differ from B.

Usage:
    python finopsflow/olap/optimize_resource_query.py
    python finopsflow/olap/optimize_resource_query.py --table focus_bench --runs 5
"""
import argparse
import statistics
import sys
import time
from pathlib import Path

import duckdb

ap = argparse.ArgumentParser()
ap.add_argument("--db", default="finopsflow.duckdb")
ap.add_argument("--table", default="focus_bench")
ap.add_argument("--runs", type=int, default=5)
ap.add_argument("--out", default=str(Path(__file__).parent / "results"))
args = ap.parse_args()

T = args.table
SUMMARY = "resource_cost_summary"
con = duckdb.connect(args.db)
try:
    rows = con.execute(f"SELECT COUNT(*) FROM {T}").fetchone()[0]
except duckdb.Error as e:
    sys.exit(f"Cannot read table {T}: {e}")
print(f"Table {T}: {rows:,} rows\n")

VARIANTS = {
    "A original": f"""
        SELECT ResourceId, ResourceName, ResourceType, ProviderName, ROUND(SUM(EffectiveCost), 2) AS effective_cost
        FROM {T} WHERE ResourceId IS NOT NULL
        GROUP BY ResourceId, ResourceName, ResourceType, ProviderName
        ORDER BY effective_cost DESC, ResourceId LIMIT 15""",
    "B single key": f"""
        SELECT ResourceId, ANY_VALUE(ResourceName) AS ResourceName, ANY_VALUE(ResourceType) AS ResourceType,
               ANY_VALUE(ProviderName) AS ProviderName, ROUND(SUM(EffectiveCost), 2) AS effective_cost
        FROM {T} WHERE ResourceId IS NOT NULL
        GROUP BY ResourceId
        ORDER BY effective_cost DESC, ResourceId LIMIT 15""",
    "C top-N then join": f"""
        WITH top AS (
            SELECT ResourceId, SUM(EffectiveCost) AS cost FROM {T}
            WHERE ResourceId IS NOT NULL GROUP BY ResourceId
            ORDER BY cost DESC, ResourceId LIMIT 15)
        SELECT t.ResourceId, ANY_VALUE(t.ResourceName) AS ResourceName, ANY_VALUE(t.ResourceType) AS ResourceType,
               ANY_VALUE(t.ProviderName) AS ProviderName, ROUND(ANY_VALUE(top.cost), 2) AS effective_cost
        FROM {T} t JOIN top ON t.ResourceId = top.ResourceId
        GROUP BY t.ResourceId
        ORDER BY effective_cost DESC, t.ResourceId""",
    "D summary table": f"""
        SELECT ResourceId, ResourceName, ResourceType, ProviderName, ROUND(effective_cost, 2) AS effective_cost
        FROM {SUMMARY} ORDER BY effective_cost DESC, ResourceId LIMIT 15""",
}

# Build the summary table used by variant D
t0 = time.perf_counter()
con.execute(f"DROP TABLE IF EXISTS {SUMMARY}")
con.execute(f"""
    CREATE TABLE {SUMMARY} AS
    SELECT ResourceId, ANY_VALUE(ResourceName) AS ResourceName, ANY_VALUE(ResourceType) AS ResourceType,
           ANY_VALUE(ProviderName) AS ProviderName, SUM(EffectiveCost) AS effective_cost
    FROM {T} WHERE ResourceId IS NOT NULL
    GROUP BY ResourceId""")
build_secs = time.perf_counter() - t0
n_summary = con.execute(f"SELECT COUNT(*) FROM {SUMMARY}").fetchone()[0]
print(f"Built {SUMMARY}: {n_summary:,} rows in {build_secs:.2f}s (one-off cost for variant D)\n")

reference = None
keys = {}
results = []
print(f"{'Variant':<20}{'Median s':>10}{'Min s':>9}{'Max s':>9}{'Speed-up':>10}")
for name, sql in VARIANTS.items():
    con.execute(sql).fetchall()  # warm-up
    times, data = [], None
    for _ in range(args.runs):
        t0 = time.perf_counter()
        data = con.execute(sql).fetchall()
        times.append(time.perf_counter() - t0)
    key = [(r[0], r[4]) for r in data]  # ResourceId and cost
    keys[name] = key
    if name.startswith("B"):
        reference = key
    same = None  # filled in after all variants have run
    med = statistics.median(times)
    base = results[0]["median"] if results else med
    results.append({"name": name, "median": med, "min": min(times), "max": max(times),
                    "speedup": base / med if med else 0, "same": same})
    print(f"{name:<20}{med:>10.3f}{min(times):>9.3f}{max(times):>9.3f}{base / med:>9.1f}x")

for r in results:
    r["same"] = keys[r["name"]] == reference
a_diff = sum(1 for x, y in zip(keys["A original"], reference) if x != y)
bcd_ok = all(r["same"] for r in results if not r["name"].startswith("A"))
print(f"\nB, C and D agree with each other: {'yes' if bcd_ok else 'NO - check!'}")
print(f"Variant A differs from B in {a_diff} of its top 15 rows "
      "(A splits resources whose name/type is NULL on some lines).")

out = Path(args.out)
out.mkdir(parents=True, exist_ok=True)
md = ["# Resource-wise query optimization", "",
      f"Table `{T}` ({rows:,} rows). Each variant: 1 warm-up run, then {args.runs} timed runs (median shown).", "",
      "| Variant | Median (s) | Min (s) | Max (s) | Speed-up vs A | Same result as B |", "|---|---:|---:|---:|---:|:---:|"]
for r in results:
    md.append(f"| {r['name']} | {r['median']:.3f} | {r['min']:.3f} | {r['max']:.3f} | {r['speedup']:.1f}x | "
              f"{'Yes' if r['same'] else 'No'} |")
md += ["", f"**Correctness:** variant A groups by ResourceId, ResourceName, ResourceType and ProviderName, so a resource "
           f"with a NULL name or type on some lines is split across rows and its cost is understated. "
           f"Variant A differs from B in {a_diff} of its top 15 rows. Variants B, C and D group by ResourceId "
           f"and agree with each other: {'yes' if bcd_ok else 'NO'}.", "", f"Variant D reads the pre-aggregated table `{SUMMARY}` ({n_summary:,} rows), which took "
           f"{build_secs:.2f} s to build. It must be rebuilt when the source data changes.", "",
       "## Variant SQL", ""]
for name, sql in VARIANTS.items():
    md += [f"**{name}**", "", "```sql", " ".join(sql.split()), "```", ""]
(out / "optimization_report.md").write_text("\n".join(md), encoding="utf-8")
print(f"\nReport: {out / 'optimization_report.md'}")
if not bcd_ok:
    print("WARNING: B, C and D should return identical results. Do not use them until checked.")
con.close()