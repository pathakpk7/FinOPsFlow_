
import duckdb
from pathlib import Path

paths = [
    "finopsflow.duckdb",
    "finopsflow/olap/finopsflow.duckdb",
    "finopsflow/olap/finopsflow.vercel.duckdb"
]

for path in paths:
    file = Path(path)

    print("\nDATABASE:", path)
    print("EXISTS:", file.exists())

    if file.exists():
        print("SIZE:", round(file.stat().st_size / (1024 * 1024), 2), "MB")

        try:
            con = duckdb.connect(str(file), read_only=True)
            tables = con.execute("SHOW TABLES").fetchall()
            print("TABLES:", tables)
            con.close()
        except Exception as error:
            print("ERROR:", error)
