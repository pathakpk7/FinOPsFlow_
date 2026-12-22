"""Member 4 - load the cleaned AWS / Azure FOCUS Parquet files into DuckDB and compare them.

Loads (if present in the folder):
    aws_focus_cross_cloud_aligned.parquet       -> aws_cross_cloud
    azure_focus_cross_cloud_aligned.parquet     -> azure_cross_cloud
    azure_focus_actual_schema_aligned.parquet   -> azure_actual_aligned
    azure_focus_amortized_schema_aligned.parquet-> azure_amortized_aligned

Then prints, for each table: rows, columns, total BilledCost / EffectiveCost, date range;
and compares the AWS and Azure cross-cloud column lists (common / only in one).

Usage:
    python finopsflow/olap/load_cross_cloud.py
    python finopsflow/olap/load_cross_cloud.py --folder datasets/processed/cleaned
"""
import argparse
import sys
from pathlib import Path

import duckdb

sys.path.insert(0, str(Path(__file__).parent))
from create_billing_tables import CORE  # the core FOCUS columns used by focus_unified

FILES = {
    "aws_focus_cross_cloud_aligned.parquet": "aws_cross_cloud",
    "azure_focus_cross_cloud_aligned.parquet": "azure_cross_cloud",
    "azure_focus_actual_schema_aligned.parquet": "azure_actual_aligned",
    "azure_focus_amortized_schema_aligned.parquet": "azure_amortized_aligned",
}

ap = argparse.ArgumentParser()
ap.add_argument("--folder", default="datasets/processed/cleaned")
ap.add_argument("--db", default="finopsflow.duckdb")
args = ap.parse_args()

folder = Path(args.folder)
con = duckdb.connect(args.db)
loaded = {}
for fname, table in FILES.items():
    f = folder / fname
    if not f.exists():
        print(f"[skip] not found: {f}")
        continue
    con.execute(f"CREATE OR REPLACE TABLE {table} AS SELECT * FROM read_parquet('{f.as_posix()}')")
    loaded[table] = {r[0]: r[1] for r in con.execute(f"DESCRIBE {table}").fetchall()}

if not loaded:
    sys.exit("Nothing loaded. Check --folder.")

print(f"\n{'Table':<26}{'Rows':>10}{'Cols':>6}{'BilledCost':>14}{'EffectiveCost':>15}  Date range")
for table, cols in loaded.items():
    n = con.execute(f"SELECT COUNT(*) FROM {table}").fetchone()[0]
    billed = con.execute(f"SELECT SUM(BilledCost) FROM {table}").fetchone()[0] if "BilledCost" in cols else None
    eff = con.execute(f"SELECT SUM(EffectiveCost) FROM {table}").fetchone()[0] if "EffectiveCost" in cols else None
    rng = ""
    if "ChargePeriodStart" in cols:
        lo, hi = con.execute(f"SELECT MIN(ChargePeriodStart), MAX(ChargePeriodStart) FROM {table}").fetchone()
        rng = f"{str(lo)[:10]} -> {str(hi)[:10]}"
    fmt = lambda v: f"{v:,.2f}" if v is not None else "n/a"
    print(f"{table:<26}{n:>10,}{len(cols):>6}{fmt(billed):>14}{fmt(eff):>15}  {rng}")

print("\nCore FOCUS columns per table (used by focus_unified):")
for table, cols in loaded.items():
    missing = [c for c in CORE if c not in cols]
    print(f"  {table:<26} missing: {missing if missing else 'none'}")

if "aws_cross_cloud" in loaded and "azure_cross_cloud" in loaded:
    a, z = set(loaded["aws_cross_cloud"]), set(loaded["azure_cross_cloud"])
    print(f"\nAWS vs Azure cross-cloud columns: {len(a & z)} in common, "
          f"{len(a - z)} only in AWS, {len(z - a)} only in Azure")
    print("  only in AWS  :", sorted(a - z)[:15], "..." if len(a - z) > 15 else "")
    print("  only in Azure:", sorted(z - a)[:15], "..." if len(z - a) > 15 else "")

if "azure_cross_cloud" in loaded and "azure_actual_aligned" in loaded:
    same_cols = set(loaded["azure_cross_cloud"]) == set(loaded["azure_actual_aligned"])
    if same_cols:
        cols = ", ".join(f'"{c}"' for c in sorted(loaded["azure_cross_cloud"]))
        diff = con.execute(f"""SELECT COUNT(*) FROM (
            (SELECT {cols} FROM azure_cross_cloud EXCEPT SELECT {cols} FROM azure_actual_aligned)
            UNION ALL
            (SELECT {cols} FROM azure_actual_aligned EXCEPT SELECT {cols} FROM azure_cross_cloud))""").fetchone()[0]
        print(f"\nazure_cross_cloud vs azure_actual_aligned: "
              f"{'identical data' if diff == 0 else f'{diff:,} differing rows'}")
    else:
        print("\nazure_cross_cloud and azure_actual_aligned have different columns, so they are not identical.")

print("\nNote: 'actual' and 'amortized' Azure tables describe the same usage costed two ways. "
      "Use one of them in focus_unified, not both, or costs are counted twice.")
con.close()