"""Member 4 - run the named queries of a .sql file against a DuckDB table or view.

The results are printed on screen. With --export-dir each query's full result is also saved
as a CSV file (one per query), so the results are kept after the terminal is closed.

Usage:
    python finopsflow/olap/run_queries.py
    python finopsflow/olap/run_queries.py --table focus_unified --sql finopsflow/olap/sql/cost_analysis_queries.sql
    python finopsflow/olap/run_queries.py --table focus_unified --sql finopsflow/olap/sql/cost_analysis_queries.sql --export-dir finopsflow/olap/results/query_results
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
p.add_argument("--export-dir", default=None, help="save each query result as a CSV file in this folder")
args = p.parse_args()

if not Path(args.db).exists():
    sys.exit(f"Database not found: {args.db}. Run load_sample_data.py first.")

text = Path(args.sql).read_text(encoding="utf-8")
# Split into (name, query) pairs using the "-- name:" markers
blocks = re.split(r"^-- name:\s*(\S+)\s*$", text, flags=re.MULTILINE)[1:]
queries = list(zip(blocks[0::2], blocks[1::2]))

export = Path(args.export_dir) if args.export_dir else None
if export:
    export.mkdir(parents=True, exist_ok=True)

con = duckdb.connect(args.db, read_only=True)
for name, sql in queries:
    sql = sql.strip().rstrip(";").replace("target_table", args.table)
    print("=" * 70)
    print(f"QUERY: {name}  (table: {args.table})")
    try:
        df = con.execute(sql).df()
        print(df.to_string(index=False))
        if export:
            df.to_csv(export / f"{args.table}__{name}.csv", index=False)
    except duckdb.Error as e:
        print(f"  Error: {e}")
con.close()
if export:
    print(f"\nResults saved as CSV files in: {export}")