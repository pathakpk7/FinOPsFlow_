"""Member 4 - inspect a Parquet file with DuckDB (no loading needed).

Usage:
    python finopsflow/olap/inspect_parquet.py datasets/aws-billing/FinOpsFlow_AWS_CUR-00001.snappy.parquet
"""
import sys
from pathlib import Path

import duckdb
import pandas as pd

pd.set_option("display.width", 200)
pd.set_option("display.max_rows", 500)
pd.set_option("display.max_colwidth", 60)

if len(sys.argv) < 2:
    sys.exit("Usage: python inspect_parquet.py <file.parquet>")
path = Path(sys.argv[1])
if not path.exists():
    sys.exit(f"File not found: {path}")

src = f"read_parquet('{path.as_posix()}')"
con = duckdb.connect()

print(f"File: {path}  ({path.stat().st_size / 1_048_576:,.1f} MB)")
rows = con.execute(f"SELECT COUNT(*) FROM {src}").fetchone()[0]
schema = con.execute(f"DESCRIBE SELECT * FROM {src}").df()[["column_name", "column_type"]]
print(f"Rows: {rows:,}   Columns: {len(schema)}")

print("\n=== COLUMNS ===")
print(schema.to_string(index=False))

# Look for cost / service / date columns, whatever naming style the file uses
names = list(schema["column_name"])
def find(*words):
    return [n for n in names if all(w in n.lower() for w in words)]

print("\n=== LIKELY KEY COLUMNS ===")
print("Cost columns:   ", find("cost")[:12])
print("Service columns:", (find("service") + find("product"))[:12])
print("Date columns:   ", (find("date") + find("start") + find("time"))[:12])

print("\n=== FIRST 3 ROWS (transposed) ===")
print(con.execute(f"SELECT * FROM {src} LIMIT 3").df().T.to_string())
con.close()