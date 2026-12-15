"""Member 4 - run the queries in sql/basic_queries.sql against a DuckDB table.

Usage:
    python finopsflow/olap/run_queries.py
    python finopsflow/olap/run_queries.py --table azure_focus
"""
import argparse
import re
import sys
from pathlib import Path

import duckdb
import pandas as pd

pd.set_option("display.width", 200)
pd.set_option("display.max_columns", 20)

p = argparse.ArgumentParser()
p.add_argument("--db", default="finopsflow.duckdb")
p.add_argument("--table", default="focus_sample")
p.add_argument("--sql", default=str(Path(__file__).parent / "sql" / "basic_queries.sql"))
args = p.parse_args()

if not Path(args.db).exists():
    sys.exit(f"Database not found: {args.db}. Run load_sample_data.py first.")

text = Path(args.sql).read_text(encoding="utf-8")
# Split into (name, query) pairs using the "-- name:" markers
blocks = re.split(r"^-- name:\s*(\S+)\s*$", text, flags=re.MULTILINE)[1:]
queries = list(zip(blocks[0::2], blocks[1::2]))

con = duckdb.connect(args.db, read_only=True)
for name, sql in queries:
    sql = sql.strip().rstrip(";").replace("target_table", args.table)
    print("=" * 70)
    print(f"QUERY: {name}  (table: {args.table})")
    try:
        print(con.execute(sql).df().to_string(index=False))
    except duckdb.Error as e:
        print(f"  Error: {e}")
con.close()
