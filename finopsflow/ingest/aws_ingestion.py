
from pathlib import Path
import pandas as pd


# AWS CUR 2.0 Parquet dataset path
INPUT_FILE = Path("datasets/aws-billing/FinOpsFlow_AWS_CUR-00001.snappy.parquet")

# Output report folder
OUTPUT_DIR = Path("reports/aws")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)


def ingest_aws_data():
    print("Starting AWS CUR 2.0 ingestion...")

    if not INPUT_FILE.exists():
        print(f"ERROR: File not found: {INPUT_FILE}")
        return

    try:
        # Read Parquet dataset
        df = pd.read_parquet(INPUT_FILE)

        # Basic dataset information
        print("\nAWS DATASET SUMMARY")
        print("-------------------")
        print("Total Rows:", len(df))
        print("Total Columns:", len(df.columns))

        # Column names and data types
        print("\nCOLUMN DATA TYPES:")
        print(df.dtypes.to_string())

        # Missing values
        missing = df.isnull().sum()
        print("\nMISSING VALUES:")
        print(missing[missing > 0].to_string())
        print("Total Missing Cells:", int(missing.sum()))

        # Save ingestion report
        report = pd.DataFrame({
            "column_name": df.columns,
            "data_type": df.dtypes.astype(str).values,
            "missing_values": missing.values
        })

        report.to_csv(OUTPUT_DIR / "aws_ingestion_report.csv", index=False)

        # Save summary
        print("\nAWS ingestion completed successfully.")
        print("Report saved to:", OUTPUT_DIR / "aws_ingestion_report.csv")

    except Exception as error:
        print("AWS ingestion failed:", error)


if __name__ == "__main__":
    ingest_aws_data()
