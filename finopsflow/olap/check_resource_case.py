"""Member 4 - find resources whose ResourceId appears with different letter case.

Azure resource ids are case-insensitive, so '/subscriptions/ABC/...' and '/subscriptions/abc/...'
are the same resource. Grouping by the exact text counts them as two.

Usage:
    python finopsflow/olap/check_resource_case.py
    python finopsflow/olap/check_resource_case.py --tables azure_cross_cloud focus_full
"""
import argparse

import duckdb

ap = argparse.ArgumentParser()
ap.add_argument("--db", default="finopsflow.duckdb")
ap.add_argument("--tables", nargs="+", default=["azure_cross_cloud", "focus_full"])
args = ap.parse_args()

con = duckdb.connect(args.db, read_only=True)
existing = {r[0] for r in con.execute("SHOW TABLES").fetchall()}
for t in args.tables:
    if t not in existing:
        print(f"[skip] table not found: {t}\n")
        continue
    total_res, total_cost = con.execute(
        f"SELECT COUNT(DISTINCT LOWER(ResourceId)), SUM(EffectiveCost) FROM {t} WHERE ResourceId IS NOT NULL").fetchone()
    split = con.execute(f"""
        SELECT LOWER(ResourceId) AS rid, COUNT(DISTINCT ResourceId) AS spellings,
               ROUND(SUM(EffectiveCost), 2) AS cost
        FROM {t} WHERE ResourceId IS NOT NULL
        GROUP BY rid HAVING COUNT(DISTINCT ResourceId) > 1 ORDER BY cost DESC""").fetchall()
    split_cost = sum(r[2] or 0 for r in split)
    print(f"{t}: {total_res:,} distinct resources (ignoring case); {len(split):,} appear with more than one spelling")
    if total_cost:
        print(f"   cost on those resources: {split_cost:,.2f} of {total_cost:,.2f} ({100 * split_cost / total_cost:.1f}%)")
    for rid, n, cost in split[:5]:
        print(f"   {n} spellings, cost {cost:>10,.2f}  ...{rid[-70:]}")
    print()
con.close()