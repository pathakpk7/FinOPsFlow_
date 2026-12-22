"""Member 4 - 18 Dec: test the monthly aggregation queries.

Runs consistency checks on a FOCUS table in DuckDB and prints PASS / FAIL for each.

Usage:
    python finopsflow/olap/test_monthly_aggregations.py --table focus_full
    python finopsflow/olap/test_monthly_aggregations.py --table focus_sample
"""
import argparse
import sys
import time

import duckdb

p = argparse.ArgumentParser()
p.add_argument("--db", default="finopsflow.duckdb")
p.add_argument("--table", default="focus_full")
p.add_argument("--tol", type=float, default=0.01, help="allowed difference in cost (default 0.01)")
args = p.parse_args()

con = duckdb.connect(args.db, read_only=True)
T = args.table
results = []


def check(name, ok, detail=""):
    results.append((name, ok))
    print(f"[{'PASS' if ok else 'FAIL'}] {name}" + (f"  -  {detail}" if detail else ""))


def one(sql):
    return con.execute(sql).fetchone()[0]


try:
    rows = one(f"SELECT COUNT(*) FROM {T}")
except duckdb.Error as e:
    sys.exit(f"Cannot read table {T}: {e}")
print(f"Testing table '{T}' ({rows:,} rows) in {args.db}\n")

# 1. Required columns exist
cols = {r[0] for r in con.execute(f"DESCRIBE {T}").fetchall()}
need = {"EffectiveCost", "BilledCost", "ChargePeriodStart", "ProviderName"}
check("Required columns present", need <= cols, f"missing: {sorted(need - cols)}" if need - cols else "")
if need - cols:
    sys.exit("Cannot continue without the required columns.")

# 2. Monthly EffectiveCost adds up to the total
total_eff = one(f"SELECT SUM(EffectiveCost) FROM {T}")
t0 = time.perf_counter()
monthly = con.execute(f"""
    SELECT DATE_TRUNC('month', ChargePeriodStart) AS m, SUM(EffectiveCost) AS c, COUNT(*) AS n
    FROM {T} GROUP BY m ORDER BY m""").fetchall()
monthly_secs = time.perf_counter() - t0
sum_monthly = sum(r[1] or 0 for r in monthly)
check("Sum of monthly EffectiveCost = total EffectiveCost",
      abs(sum_monthly - total_eff) <= args.tol,
      f"monthly {sum_monthly:,.2f} vs total {total_eff:,.2f}")

# 3. Same for BilledCost
total_bil = one(f"SELECT SUM(BilledCost) FROM {T}")
sum_monthly_bil = one(f"SELECT SUM(c) FROM (SELECT SUM(BilledCost) c FROM {T} GROUP BY DATE_TRUNC('month', ChargePeriodStart))")
check("Sum of monthly BilledCost = total BilledCost",
      abs(sum_monthly_bil - total_bil) <= args.tol,
      f"monthly {sum_monthly_bil:,.2f} vs total {total_bil:,.2f}")

# 4. Row counts per month add up to the table size
check("Rows across months = total rows", sum(r[2] for r in monthly) == rows,
      f"{sum(r[2] for r in monthly):,} vs {rows:,}")

# 5. No rows lost because the date is missing
null_dates = one(f"SELECT COUNT(*) FROM {T} WHERE ChargePeriodStart IS NULL")
check("No NULL ChargePeriodStart", null_dates == 0, f"{null_dates:,} rows with NULL date" if null_dates else "")

# 6. Two different ways of grouping by month agree (DATE_TRUNC vs strftime)
alt = dict(con.execute(
    f"SELECT strftime(ChargePeriodStart, '%Y-%m') k, ROUND(SUM(EffectiveCost), 2) FROM {T} GROUP BY k").fetchall())
mine = {r[0].strftime("%Y-%m"): round(r[1] or 0, 2) for r in monthly if r[0] is not None}
bad = [k for k in mine if abs(mine[k] - (alt.get(k) or 0)) > args.tol]
check("DATE_TRUNC and strftime give the same monthly totals", not bad, f"differences in: {bad}" if bad else "")

# 7. Provider split adds up to the total
prov_sum = one(f"SELECT SUM(c) FROM (SELECT SUM(EffectiveCost) c FROM {T} GROUP BY ProviderName)")
check("Sum across providers = total EffectiveCost", abs(prov_sum - total_eff) <= args.tol,
      f"{prov_sum:,.2f} vs {total_eff:,.2f}")

# 8. No NULL EffectiveCost
null_eff = one(f"SELECT COUNT(*) FROM {T} WHERE EffectiveCost IS NULL")
check("No NULL EffectiveCost", null_eff == 0, f"{null_eff:,} rows" if null_eff else "")

print("\nMonthly summary:")
print(f"{'Month':<12}{'Rows':>12}{'EffectiveCost':>18}")
for m, c, n in monthly:
    print(f"{str(m)[:10]:<12}{n:>12,}{(c or 0):>18,.2f}")
print(f"\nMonthly aggregation query took {monthly_secs * 1000:,.0f} ms")

failed = [n for n, ok in results if not ok]
print(f"\n{len(results) - len(failed)}/{len(results)} checks passed")
con.close()
sys.exit(1 if failed else 0)