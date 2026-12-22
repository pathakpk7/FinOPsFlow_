import sys
import pandas as pd

csv_path = sys.argv[1] if len(sys.argv) > 1 else "datasets/focus_sample_100000_csv.gz"

try:
    df = pd.read_csv(csv_path, low_memory=False)
except FileNotFoundError:
    sys.exit(f"File not found: {csv_path}")
except UnicodeDecodeError:
    df = pd.read_csv(csv_path, encoding="latin-1", low_memory=False)

print("=== CSV READ SUCCESSFUL ===")
print(f"File:    {csv_path}")
print(f"Rows:    {len(df):,}")
print(f"Columns: {len(df.columns)}")

print("\n=== COLUMN NAMES & TYPES ===")
print(df.dtypes.to_string())

print("\n=== FIRST 5 ROWS ===")
print(df.head().T.to_string())

print("\n=== MISSING VALUES (top 10 columns) ===")
print(df.isna().sum().sort_values(ascending=False).head(10).to_string())