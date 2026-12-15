
from pathlib import Path
import pandas as pd

# Configurable input and output paths
INPUT_DIR = Path("datasets/azure-billing")
OUTPUT_DIR = Path("reports/azure")

# Process large CSV files in chunks
CHUNK_SIZE = 50000


def ingest_azure_data():

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    csv_files = list(INPUT_DIR.glob("*.csv"))

    if not csv_files:
        print("No Azure CSV files found:", INPUT_DIR.resolve())
        return

    summary = []

    print("Starting Azure billing ingestion...")
    print("Total CSV files:", len(csv_files))

    for csv_file in csv_files:

        try:
            print("\nProcessing:", csv_file.name)

            total_rows = 0
            total_missing = 0
            columns = []
            data_types = {}

            for chunk in pd.read_csv(
                csv_file,
                chunksize=CHUNK_SIZE,
                low_memory=False
            ):

                if not columns:
                    columns = chunk.columns.tolist()
                    data_types = chunk.dtypes.astype(str).to_dict()

                total_rows += len(chunk)
                total_missing += int(chunk.isnull().sum().sum())

            summary.append({
                "file_name": csv_file.name,
                "status": "Success",
                "total_rows": total_rows,
                "total_columns": len(columns),
                "missing_values": total_missing,
                "column_names": ", ".join(columns),
                "data_types": str(data_types),
                "error": ""
            })

            print("Rows:", total_rows)
            print("Columns:", len(columns))
            print("Missing values:", total_missing)
            print("Status: Success")

        except Exception as error:

            summary.append({
                "file_name": csv_file.name,
                "status": "Failed",
                "total_rows": 0,
                "total_columns": 0,
                "missing_values": 0,
                "column_names": "",
                "data_types": "",
                "error": str(error)
            })

            print("Failed:", error)

    report = pd.DataFrame(summary)

    report.to_csv(
        OUTPUT_DIR / "azure_ingestion_summary.csv",
        index=False
    )

    print("\nAzure ingestion completed.")
    print("Report saved at:", OUTPUT_DIR / "azure_ingestion_summary.csv")


if __name__ == "__main__":
    ingest_azure_data()
