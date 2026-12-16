
from pathlib import Path
import duckdb

# Project root directory
PROJECT_ROOT = Path(__file__).resolve().parents[2]

# Azure Parquet directory
INPUT_DIR = PROJECT_ROOT / "datasets" / "parquet" / "azure"

# DuckDB database
DB_PATH = PROJECT_ROOT / "datasets" / "finopsflow.duckdb"


def load_azure_tables():
    con = duckdb.connect(str(DB_PATH))

    file_groups = {
        "azure_reservation_details": [
            "EA-Reservations-Details.parquet",
            "MCA-Reservations-Details.parquet",
        ],
        "azure_reservation_recommendations": [
            "EA-Reservations-Recommendations.parquet",
            "MCA-Reservations-Recommendations.parquet",
        ],
        "azure_reservation_transactions": [
            "EA-Reservations-Transactions.parquet",
            "MCA-Reservations-Transactions.parquet",
        ],
    }

    try:
        for table_name, filenames in file_groups.items():
            files = [str(INPUT_DIR / name) for name in filenames]

            missing_files = [f for f in files if not Path(f).exists()]
            if missing_files:
                raise FileNotFoundError(
                    f"Missing input files: {missing_files}"
                )

            file_list = "[" + ", ".join(
                "'" + f.replace("\\", "/") + "'" for f in files
            ) + "]"

            con.execute(
                f"""
                CREATE OR REPLACE TABLE {table_name} AS
                SELECT *
                FROM read_parquet({file_list}, union_by_name=true)
                """
            )

            count = con.execute(
                f"SELECT COUNT(*) FROM {table_name}"
            ).fetchone()[0]

            print(f"{table_name}: {count} rows")

        print("\nAzure DuckDB loading completed successfully!")

    finally:
        con.close()


if __name__ == "__main__":
    load_azure_tables()
