"""Member 4 - count the rows in every dataset file, to find a candidate for the 10M-row benchmark.

Reads CSV, CSV.GZ, Parquet and JSONL files under a folder with DuckDB (no loading needed).

Usage:
    python finopsflow/olap/count_dataset_rows.py
    python finopsflow/olap/count_dataset_rows.py --folder datasets
"""
import argparse
import time
from pathlib import Path

import duckdb

EXTS = (".csv", ".csv.gz", ".parquet", ".jsonl", ".json")


def count_file(con, f: Path):
    p = f.as_posix().replace("'", "''")
    name = f.name.lower()
    if name.endswith(".parquet"):
        src = f"read_parquet('{p}')"
    elif name.endswith((".jsonl", ".json")):
        src = f"read_json_auto('{p}')"
    else:
        # all_varchar skips type detection, so counting is fast and cannot fail on mixed types
        src = f"read_csv('{p}', header = true, all_varchar = true, nullstr = 'NULL')"
    rows = con.execute(f"SELECT COUNT(*) FROM {src}").fetchone()[0]
    cols = len(con.execute(f"DESCRIBE SELECT * FROM {src}").fetchall())
    return rows, cols


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--folder", default="datasets")
    args = ap.parse_args()

    root = Path(args.folder)
    if not root.exists():
        raise SystemExit(f"Folder not found: {root}")
    files = sorted(f for f in root.rglob("*") if f.is_file() and f.name.lower().endswith(EXTS))
    print(f"Found {len(files)} data files under {root}\n")

    con = duckdb.connect()
    results = []
    for f in files:
        size_mb = f.stat().st_size / 1_048_576
        t0 = time.time()
        try:
            rows, cols = count_file(con, f)
            results.append((str(f.relative_to(root)), size_mb, rows, cols, ""))
            print(f"  {f.name}: {rows:,} rows ({time.time() - t0:.1f}s)", flush=True)
        except Exception as e:
            msg = str(e).splitlines()[0][:70]
            results.append((str(f.relative_to(root)), size_mb, -1, 0, msg))
            print(f"  {f.name}: could not read ({msg})", flush=True)

    print("\n" + "=" * 100)
    print(f"{'File':<62}{'MB':>9}{'Rows':>14}{'Cols':>6}")
    for name, mb, rows, cols, err in sorted(results, key=lambda r: -r[2]):
        shown = f"{rows:,}" if rows >= 0 else "unreadable"
        flag = "   <-- 10M+ rows" if rows >= 10_000_000 else ""
        print(f"{name[-61:]:<62}{mb:>9,.1f}{shown:>14}{cols:>6}{flag}")

    biggest = max((r for r in results if r[2] >= 0), key=lambda r: r[2], default=None)
    if biggest:
        print(f"\nLargest single file: {biggest[0]} with {biggest[2]:,} rows")
        if biggest[2] < 10_000_000:
            print("No single file reaches 10M rows. Combining files of the same schema "
                  "(or repeating rows) would be needed for a 10M-row benchmark.")


if __name__ == "__main__":
    main()
