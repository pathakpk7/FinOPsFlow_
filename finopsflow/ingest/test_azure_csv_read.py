import sys
from pathlib import Path
import pandas as pd

folder = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("datasets/azure-billing")

files = sorted(folder.glob("*.csv"))
if not files:
    sys.exit(f"No CSV files found in: {folder}")

summary = []
for f in files:
    try:
        df = pd.read_csv(f, low_memory=False)
    except UnicodeDecodeError:
        df = pd.read_csv(f, encoding="latin-1", low_memory=False)

    print("=" * 70)
    print(f"FILE:    {f.name}")
    print(f"Rows:    {len(df):,}")
    print(f"Columns: {len(df.columns)}")
    print("\nColumn names & types:")
    print(df.dtypes.to_string())
    print("\nFirst 3 rows:")
    print(df.head(3).T.to_string())
    missing = df.isna().sum()
    missing = missing[missing > 0]
    print("\nColumns with missing values:",
          missing.to_dict() if len(missing) else "none")
    summary.append((f.name, len(df), len(df.columns)))

print("\n" + "=" * 70)
print("SUMMARY")
for name, rows, cols in summary:
    print(f"{name:<45} {rows:>8,} rows  {cols:>3} cols")