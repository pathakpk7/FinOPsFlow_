"""Member 4 - DuckDB loader (reviewed version, 14 Dec; Parquet support added 15 Dec).

Loads any CSV / CSV.GZ / Parquet file into a table in a DuckDB database, then validates it.

Usage examples:
    python finopsflow/olap/load_sample_data.py
    python finopsflow/olap/load_sample_data.py --csv datasets/FOCUS-1.0/focus_sample.csv --table focus_sample
    python finopsflow/olap/load_sample_data.py --csv datasets/azure-billing/EA-Cost-FOCUS_1.0.csv --table azure_focus
    python finopsflow/olap/load_sample_data.py --csv datasets/FOCUS-1.0/focus_data_table.csv.gz --table focus_full
    python finopsflow/olap/load_sample_data.py --csv datasets/aws-billing/FinOpsFlow_AWS_CUR-00001.snappy.parquet --table aws_cur
"""
import argparse
import re
import sys
from pathlib import Path

import duckdb

# Columns we expect in a FOCUS 1.0 file (used for a friendly validation report)
KEY_FOCUS_COLUMNS = [
    "BilledCost", "EffectiveCost", "ServiceName", "ProviderName",
    "BillingCurrency", "ChargePeriodStart", "ChargePeriodEnd",
]


def parse_args():
    p = argparse.ArgumentParser(description="Load a CSV into DuckDB and validate it.")
    p.add_argument("--csv", default="datasets/FOCUS-1.0/focus_sample.csv",
                   help="path to a .csv, .csv.gz or .parquet file")
    p.add_argument("--table", default="focus_sample", help="table name to create")
    p.add_argument("--db", default="finopsflow.duckdb", help="DuckDB database file")
    p.add_argument("--sample-size", type=int, default=-1,
                   help="rows DuckDB scans to detect column types. Default -1 = all rows "
                        "(safest). A smaller value is faster but the load can fail if a "
                        "column's type changes later in the file.")
    return p.parse_args()


def main():
    args = parse_args()

    csv_path = Path(args.csv)
    if not csv_path.exists():
        sys.exit(f"File not found: {csv_path}")
    if not re.fullmatch(r"[A-Za-z_][A-Za-z0-9_]*", args.table):
        sys.exit(f"Invalid table name: {args.table!r} (use letters, digits, underscore)")

    size_mb = csv_path.stat().st_size / 1_048_576
    print(f"Loading {csv_path} ({size_mb:,.1f} MB) into table '{args.table}' ...")

    con = duckdb.connect(args.db)
    try:
        # DuckDB reads .csv.gz and .parquet directly, no need to unzip or convert.
        # The CSV files write missing values as the text NULL, so treat it as NULL.
        if csv_path.suffix.lower() == ".parquet":
            source = f"read_parquet('{csv_path.as_posix()}')"
        else:
            source = (f"read_csv('{csv_path.as_posix()}', "
                      f"header = true, nullstr = 'NULL', sample_size = {args.sample_size})")
        con.execute(f"CREATE OR REPLACE TABLE {args.table} AS SELECT * FROM {source}")
    except duckdb.Error as e:
        sys.exit(f"Load failed: {e}")

    # ---- Validation report ----
    rows = con.execute(f"SELECT COUNT(*) FROM {args.table}").fetchone()[0]
    columns = con.execute(f"DESCRIBE {args.table}").df()
    names = set(columns["column_name"])

    print(f"\nLoaded {rows:,} rows and {len(columns)} columns")
    if rows == 0:
        sys.exit("WARNING: table is empty - check the file.")

    present = [c for c in KEY_FOCUS_COLUMNS if c in names]
    missing = [c for c in KEY_FOCUS_COLUMNS if c not in names]
    print(f"FOCUS key columns present: {len(present)}/{len(KEY_FOCUS_COLUMNS)}")
    if missing:
        print(f"  Missing (file may not be FOCUS format): {missing}")

    if "BilledCost" in names:
        total, nulls = con.execute(
            f"SELECT SUM(BilledCost), COUNT(*) - COUNT(BilledCost) FROM {args.table}"
        ).fetchone()
        print(f"Total BilledCost: {total:,.2f}   (rows with NULL BilledCost: {nulls:,})")
    if "ChargePeriodStart" in names:
        lo, hi = con.execute(
            f"SELECT MIN(ChargePeriodStart), MAX(ChargePeriodStart) FROM {args.table}"
        ).fetchone()
        print(f"Date range: {lo}  ->  {hi}")
    if "ProviderName" in names:
        providers = con.execute(
            f"SELECT ProviderName, COUNT(*) n FROM {args.table} GROUP BY 1 ORDER BY 2 DESC"
        ).fetchall()
        print("Providers:", ", ".join(f"{p} ({n:,})" for p, n in providers))

    print("\nTables now in", args.db + ":")
    for (t,) in con.execute("SHOW TABLES").fetchall():
        n = con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        print(f"  {t}: {n:,} rows")

    con.close()
    print("\nLoad check PASSED")


if __name__ == "__main__":
    main()