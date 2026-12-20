"""Member 4 - build the common analytical layer on top of the FOCUS-format tables.

Creates:
  focus_unified      view  - the core FOCUS columns of several tables stacked into one
                             (missing columns become NULL, each row carries a SourceTable label)
  v_provider_summary view  - cost and line items per provider
  v_monthly_cost     view  - cost per month and provider
  v_service_cost     view  - cost per provider, service category and service

Usage:
    python finopsflow/olap/create_billing_tables.py
    python finopsflow/olap/create_billing_tables.py --tables aws_focus focus_full azure_focus

Then run any FOCUS query against the view:
    python finopsflow/olap/run_queries.py --table focus_unified --sql finopsflow/olap/sql/cost_analysis_queries.sql
"""
import argparse
import sys

import duckdb

# Core FOCUS columns kept in the unified view, with the type they are cast to.
CORE = {
    "ProviderName": "VARCHAR", "BillingAccountId": "VARCHAR", "SubAccountId": "VARCHAR",
    "ChargePeriodStart": "TIMESTAMP", "ChargeCategory": "VARCHAR",
    "ServiceName": "VARCHAR", "ServiceCategory": "VARCHAR",
    "ResourceId": "VARCHAR", "ResourceName": "VARCHAR", "ResourceType": "VARCHAR",
    "RegionName": "VARCHAR", "BillingCurrency": "VARCHAR",
    "BilledCost": "DOUBLE", "EffectiveCost": "DOUBLE", "ListCost": "DOUBLE", "ContractedCost": "DOUBLE",
    "ConsumedQuantity": "DOUBLE", "PricingUnit": "VARCHAR",
}


def select_for(con, table):
    cols = {r[0]: r[1] for r in con.execute(f"DESCRIBE {table}").fetchall()}
    parts, missing = [], []
    for name, target in CORE.items():
        if name not in cols:
            missing.append(name)
            continue
        ctype = cols[name].upper()
        if target == "TIMESTAMP" and ("TIME ZONE" in ctype or ctype.startswith("TIMESTAMPTZ")):
            # time-zone aware -> plain UTC timestamp, so tables with and without a zone line up
            expr = f"CAST({name} AT TIME ZONE 'UTC' AS TIMESTAMP)"
        else:
            expr = f"CAST({name} AS {target})"
        parts.append(f"{expr} AS {name}")
    parts.append(f"'{table}' AS SourceTable")
    return f"SELECT {', '.join(parts)} FROM {table}", missing


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", default="finopsflow.duckdb")
    ap.add_argument("--tables", nargs="+", default=["aws_focus", "focus_full"],
                    help="FOCUS-format tables to combine")
    args = ap.parse_args()

    con = duckdb.connect(args.db)
    existing = {r[0] for r in con.execute("SHOW TABLES").fetchall()}
    selects = []
    for t in args.tables:
        if t not in existing:
            print(f"[skip] table not found: {t}")
            continue
        sql, missing = select_for(con, t)
        n = con.execute(f"SELECT COUNT(*) FROM {t}").fetchone()[0]
        print(f"[ok]   {t}: {n:,} rows" + (f"  (no {', '.join(missing)} -> NULL)" if missing else ""))
        selects.append(sql)
    if not selects:
        sys.exit("No usable tables.")

    con.execute("CREATE OR REPLACE VIEW focus_unified AS " + " UNION ALL BY NAME ".join(selects))
    con.execute("""
        CREATE OR REPLACE VIEW v_provider_summary AS
        SELECT ProviderName, SourceTable, COUNT(*) AS line_items,
               ROUND(SUM(EffectiveCost), 2) AS effective_cost, ROUND(SUM(BilledCost), 2) AS billed_cost
        FROM focus_unified GROUP BY ProviderName, SourceTable""")
    con.execute("""
        CREATE OR REPLACE VIEW v_monthly_cost AS
        SELECT DATE_TRUNC('month', ChargePeriodStart) AS month, ProviderName,
               COUNT(*) AS line_items, ROUND(SUM(EffectiveCost), 2) AS effective_cost,
               ROUND(SUM(BilledCost), 2) AS billed_cost
        FROM focus_unified GROUP BY month, ProviderName""")
    con.execute("""
        CREATE OR REPLACE VIEW v_service_cost AS
        SELECT ProviderName, ServiceCategory, ServiceName, COUNT(*) AS line_items,
               ROUND(SUM(EffectiveCost), 2) AS effective_cost
        FROM focus_unified GROUP BY ProviderName, ServiceCategory, ServiceName""")

    total = con.execute("SELECT COUNT(*) FROM focus_unified").fetchone()[0]
    print(f"\nView focus_unified created: {total:,} rows from {len(selects)} table(s)")
    print("Also created: v_provider_summary, v_monthly_cost, v_service_cost\n")
    print("v_provider_summary:")
    print(con.execute("SELECT * FROM v_provider_summary ORDER BY effective_cost DESC").df().to_string(index=False))
    print("\nv_monthly_cost:")
    print(con.execute("SELECT * FROM v_monthly_cost ORDER BY month, ProviderName").df().to_string(index=False))
    con.close()


if __name__ == "__main__":
    main()