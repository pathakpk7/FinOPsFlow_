"""Member 4 - reconcile the DuckDB tables and views against their source files.

For every source file it records the path, size and SHA-256, then recomputes the row count and the cost
totals directly from the file (read straight from disk, independent of how the table was loaded) and compares
them with the DuckDB table that was loaded from it. It also prints the definition of the focus_unified view and
checks that the view equals the sum of its source tables.

Read-only: nothing is modified. Writes results/reconciliation.md.

Usage:
    python finopsflow/olap/reconcile_sources.py
    python finopsflow/olap/reconcile_sources.py --skip-large      # skip the 473 MB FOCUS file (faster)
"""
import argparse
import hashlib
import sys
from datetime import datetime
from pathlib import Path

import duckdb

# label, DuckDB table, source file (relative to the project root), how it is read
SOURCES = [
    ("focus_full", "focus_full", "datasets/FOCUS-1.0/focus_data_table.csv.gz", "csv"),
    ("aws_cross_cloud", "aws_cross_cloud", "datasets/processed/cleaned/aws_focus_cross_cloud_aligned.parquet", "parquet"),
    ("azure_cross_cloud", "azure_cross_cloud", "datasets/processed/cleaned/azure_focus_cross_cloud_aligned.parquet", "parquet"),
    ("azure_actual_aligned (reference)", "azure_actual_aligned", "datasets/processed/cleaned/azure_focus_actual_schema_aligned.parquet", "parquet"),
    ("azure_amortized_aligned (not in the view)", "azure_amortized_aligned", "datasets/processed/cleaned/azure_focus_amortized_schema_aligned.parquet", "parquet"),
]
UNIFIED_PARTS = ["aws_cross_cloud", "azure_cross_cloud"]
TOL = 0.01

ap = argparse.ArgumentParser()
ap.add_argument("--db", default="finopsflow.duckdb")
ap.add_argument("--root", default=".")
ap.add_argument("--out", default=str(Path(__file__).parent / "results"))
ap.add_argument("--skip-large", action="store_true", help="skip files over 100 MB")
args = ap.parse_args()

root = Path(args.root)
if not Path(args.db).exists():
    sys.exit(f"Database not found: {args.db}")
con = duckdb.connect(args.db, read_only=True)
existing = {r[0] for r in con.execute("SHOW TABLES").fetchall()}
LINES = []


def say(t=""):
    print(t, flush=True)
    LINES.append(t)


def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(8 * 1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def file_totals(path, kind):
    p = path.as_posix().replace("'", "''")
    if kind == "parquet":
        src = f"read_parquet('{p}')"
        cast = lambda c: f"SUM(CAST({c} AS DOUBLE))"
    else:  # read everything as text and convert, so the result does not depend on type detection
        src = f"read_csv('{p}', header = true, all_varchar = true, nullstr = 'NULL')"
        cast = lambda c: f"SUM(TRY_CAST({c} AS DOUBLE))"
    return con.execute(f"SELECT COUNT(*), {cast('EffectiveCost')}, {cast('BilledCost')} FROM {src}").fetchone()


def table_totals(name):
    return con.execute(f'SELECT COUNT(*), SUM(CAST(EffectiveCost AS DOUBLE)), SUM(CAST(BilledCost AS DOUBLE)) FROM "{name}"').fetchone()

def focus_full_extra_totals(path, table):
    p = path.as_posix().replace("'", "''")

    file_result = con.execute(f"""
        SELECT
            SUM(TRY_CAST(ListCost AS DOUBLE)),
            SUM(TRY_CAST(ContractedCost AS DOUBLE))
        FROM read_csv(
            '{p}',
            header = true,
            all_varchar = true,
            nullstr = 'NULL'
        )
    """).fetchone()

    table_result = con.execute(f"""
        SELECT
            SUM(CAST(ListCost AS DOUBLE)),
            SUM(CAST(ContractedCost AS DOUBLE))
        FROM "{table}"
    """).fetchone()

    return file_result, table_result


def close(a, b):
    return abs(float(a or 0) - float(b or 0)) <= TOL


say(f"Reconciliation run {datetime.now():%Y-%m-%d %H:%M}   database: {args.db}")
say("")
results = {}
all_ok = True
for label, table, rel, kind in SOURCES:
    path = root / rel
    say(f"## {label}")
    say(f"- source file: `{rel}`")
    if not path.exists():
        say("- file not found, skipped\n")
        continue
    size_mb = path.stat().st_size / 1048576
    if args.skip_large and size_mb > 100:
        say(f"- {size_mb:,.0f} MB: skipped (--skip-large)\n")
        continue
    say(f"- size: {size_mb:,.1f} MB; SHA-256: `{sha256(path)}`")
    f_rows, f_eff, f_bil = file_totals(path, kind)
    say(f"- file totals:  rows {f_rows:,}, EffectiveCost {f_eff or 0:,.2f}, BilledCost {f_bil or 0:,.2f}")
    if table not in existing:
        say(f"- DuckDB table `{table}`: not found\n")
        all_ok = False
        continue
    t_rows, t_eff, t_bil = table_totals(table)
    say(f"- table `{table}`: rows {t_rows:,}, EffectiveCost {t_eff or 0:,.2f}, BilledCost {t_bil or 0:,.2f}")
    ok = f_rows == t_rows and close(f_eff, t_eff) and close(f_bil, t_bil)
    all_ok &= ok
    say(f"- file vs table: **{'MATCH' if ok else 'MISMATCH'}**\n")
    if table == "focus_full":
        file_extra, table_extra = focus_full_extra_totals(path, table)

        say(f"- file ListCost: {file_extra[0]:,.2f}")
        say(f"- table ListCost: {table_extra[0]:,.2f}")

        say(f"- file ContractedCost: {file_extra[1]:,.2f}")
        say(f"- table ContractedCost: {table_extra[1]:,.2f}")

        extra_ok = (
            close(file_extra[0], table_extra[0])
            and close(file_extra[1], table_extra[1])
        )

        all_ok &= extra_ok
        say(f"- ListCost and ContractedCost: **{'MATCH' if extra_ok else 'MISMATCH'}**")
    results[table] = (t_rows, t_eff or 0, t_bil or 0)

say("## focus_unified (view)")
say("## Source date ranges and scope")
say("- AWS: December 2026 (163 rows).")
say("- Azure: June 2024 (135,253 rows).")
say("- These datasets cover different billing periods; focus_unified is not a same-period provider comparison.")
say("- focus_full is a separate public FOCUS 1.0 sample used for large-scale OLAP testing.")
say("")
if "focus_unified" not in existing:
    say("- view not found\n")
else:
    defn = con.execute("SELECT sql FROM duckdb_views() WHERE view_name = 'focus_unified'").fetchone()
    say("- definition (UNION ALL BY NAME of the core FOCUS columns):")
    say("```sql\n" + (defn[0] if defn else "n/a") + "\n```")
    by_src = con.execute("SELECT SourceTable, COUNT(*), SUM(CAST(EffectiveCost AS DOUBLE)), SUM(CAST(BilledCost AS DOUBLE)) FROM focus_unified "
                         "GROUP BY SourceTable ORDER BY SourceTable").fetchall()
    say("- rows and cost by SourceTable:")
    for s, n, e, b in by_src:
        say(f"  - `{s}`: rows {n:,}, EffectiveCost {e or 0:,.2f}, BilledCost {b or 0:,.2f}")
    seen = {s for s, *_ in by_src}
    if seen != set(UNIFIED_PARTS):
        say(f"- NOTE: the view currently contains {sorted(seen)}, not the default {UNIFIED_PARTS}. "
            "Rebuild with `python finopsflow/olap/create_billing_tables.py` to get the default.")
    v_rows, v_eff, v_bil = con.execute("SELECT COUNT(*), SUM(CAST(EffectiveCost AS DOUBLE)), SUM(CAST(BilledCost AS DOUBLE)) FROM focus_unified").fetchone()
    parts = [results[t] for t in seen if t in results]
    if parts and len(parts) == len(seen):
        s_rows, s_eff, s_bil = sum(p[0] for p in parts), sum(p[1] for p in parts), sum(p[2] for p in parts)
        ok = v_rows == s_rows and close(v_eff, s_eff) and close(v_bil, s_bil)
        all_ok &= ok
        say(f"- view total: rows {v_rows:,}, EffectiveCost {v_eff or 0:,.2f}, BilledCost {v_bil or 0:,.2f}")
        say(f"- sum of its source tables: rows {s_rows:,}, EffectiveCost {s_eff:,.2f}, BilledCost {s_bil:,.2f}")
        say(f"- view vs source tables: **{'MATCH' if ok else 'MISMATCH'}**")
    else:
        say(f"- view total: rows {v_rows:,}, EffectiveCost {v_eff or 0:,.2f}, BilledCost {v_bil or 0:,.2f} "
            "(source tables were not all checked above, so no comparison)")

say("")
say(f"OVERALL: {'ALL CHECKS MATCH' if all_ok else 'AT LEAST ONE MISMATCH, see above'} (tolerance {TOL})")
out = Path(args.out)
out.mkdir(parents=True, exist_ok=True)
(out / "reconciliation.md").write_text("# Source reconciliation\n\n" + "\n".join(LINES), encoding="utf-8")
print(f"\nSaved: {out / 'reconciliation.md'}")
con.close()
sys.exit(0 if all_ok else 1)