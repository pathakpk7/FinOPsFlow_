"""Member 4 - Day 4: load sample CSV data into DuckDB.

Usage:
    python finopsflow/olap/load_sample_data.py [csv_path] [db_path]
Default CSV: datasets/FOCUS-1.0/focus_sample.csv
Default DB : finopsflow.duckdb
"""
import sys
from pathlib import Path
import duckdb

csv_path = sys.argv[1] if len(sys.argv) > 1 else "datasets/FOCUS-1.0/focus_sample.csv"
db_path = sys.argv[2] if len(sys.argv) > 2 else "finopsflow.duckdb"

if not Path(csv_path).exists():
    sys.exit(f"File not found: {csv_path}")

con = duckdb.connect(db_path)

# Load the CSV into a table. The file writes missing values as the text NULL.
con.execute(f"""
    CREATE OR REPLACE TABLE focus_sample AS
    SELECT * FROM read_csv('{Path(csv_path).as_posix()}',
                           header = true, nullstr = 'NULL', sample_size = -1)
""")

rows = con.execute("SELECT COUNT(*) FROM focus_sample").fetchone()[0]
cols = len(con.execute("DESCRIBE focus_sample").fetchall())
print(f"Loaded {rows:,} rows and {cols} columns into table 'focus_sample'")
print(f"Database file: {db_path}")

print("\n=== First 5 rows (selected columns) ===")
print(con.execute("""
    SELECT ProviderName, ServiceName, BilledCost, BillingCurrency, ChargePeriodStart
    FROM focus_sample LIMIT 5
""").df().to_string(index=False))

print("\n=== Column names and types ===")
print(con.execute("DESCRIBE focus_sample").df()[["column_name", "column_type"]].to_string(index=False))

con.close()
