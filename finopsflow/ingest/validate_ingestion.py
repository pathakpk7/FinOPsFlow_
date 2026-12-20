
from pathlib import Path
import pandas as pd

# Configurable paths
AWS_FILE = Path(
    "datasets/aws-billing/FinOpsFlow_AWS_CUR-00001.snappy.parquet"
)

AZURE_DIR = Path("datasets/azure-billing")
AZURE_PARQUET_DIR = Path("datasets/parquet/azure")

REPORT_DIR = Path("reports/validation")


def validate_dataframe(df, file_name):

    # Handle complex columns containing lists
    try:
        duplicate_rows = int(df.duplicated().sum())
    except (TypeError, ValueError):
        duplicate_rows = "Not calculated (complex/list columns)"

    return {
        "file_name": file_name,
        "rows": len(df),
        "columns": len(df.columns),
        "missing_values": int(df.isnull().sum().sum()),
        "duplicate_rows": duplicate_rows,
        "data_types": str(df.dtypes.astype(str).to_dict()),
        "status": "Success",
        "error": ""
    }


def validate_aws():

    print("\nValidating AWS Parquet...")

    if not AWS_FILE.exists():
        print("AWS file not found:", AWS_FILE)

        return {
            "file_name": AWS_FILE.name,
            "rows": 0,
            "columns": 0,
            "missing_values": 0,
            "duplicate_rows": "",
            "data_types": "",
            "status": "Failed",
            "error": "AWS Parquet file not found"
        }

    try:
        df = pd.read_parquet(AWS_FILE)

        result = validate_dataframe(df, AWS_FILE.name)

        print("Rows:", result["rows"])
        print("Columns:", result["columns"])
        print("Missing values:", result["missing_values"])
        print("Duplicate rows:", result["duplicate_rows"])
        print("AWS validation successful.")

        return result

    except Exception as error:

        print("AWS validation failed:", error)

        return {
            "file_name": AWS_FILE.name,
            "rows": 0,
            "columns": 0,
            "missing_values": 0,
            "duplicate_rows": "",
            "data_types": "",
            "status": "Failed",
            "error": str(error)
        }


def validate_azure_csv():

    print("\nValidating Azure CSV files...")

    results = []

    if not AZURE_DIR.exists():
        print("Azure CSV directory not found.")

        return results

    for file in AZURE_DIR.glob("*.csv"):

        try:
            rows = 0
            columns = 0
            missing = 0
            duplicates = 0
            data_types = {}

            for chunk in pd.read_csv(
                file,
                chunksize=50000,
                low_memory=False
            ):

                rows += len(chunk)
                columns = len(chunk.columns)

                missing += int(
                    chunk.isnull().sum().sum()
                )

                duplicates += int(
                    chunk.duplicated().sum()
                )

                if not data_types:
                    data_types = (
                        chunk.dtypes.astype(str).to_dict()
                    )

            result = {
                "file_name": file.name,
                "rows": rows,
                "columns": columns,
                "missing_values": missing,
                "duplicate_rows": duplicates,
                "data_types": str(data_types),
                "status": "Success",
                "error": ""
            }

            results.append(result)

            print(
                file.name,
                "| Rows:", rows,
                "| Columns:", columns,
                "| Status: Success"
            )

        except Exception as error:

            print(file.name, "| Failed:", error)

            results.append({
                "file_name": file.name,
                "rows": 0,
                "columns": 0,
                "missing_values": 0,
                "duplicate_rows": "",
                "data_types": "",
                "status": "Failed",
                "error": str(error)
            })

    return results


def validate_azure_parquet():

    print("\nValidating Azure Parquet files...")

    results = []

    if not AZURE_PARQUET_DIR.exists():
        print("Azure Parquet directory not found.")

        return results

    for file in AZURE_PARQUET_DIR.glob("*.parquet"):

        try:
            df = pd.read_parquet(file)

            result = validate_dataframe(
                df,
                file.name
            )

            results.append(result)

            print(
                file.name,
                "| Rows:", result["rows"],
                "| Columns:", result["columns"],
                "| Status: Success"
            )

        except Exception as error:

            print(file.name, "| Failed:", error)

            results.append({
                "file_name": file.name,
                "rows": 0,
                "columns": 0,
                "missing_values": 0,
                "duplicate_rows": "",
                "data_types": "",
                "status": "Failed",
                "error": str(error)
            })

    return results


def main():

    REPORT_DIR.mkdir(
        parents=True,
        exist_ok=True
    )

    all_results = []

    # AWS validation
    all_results.append(validate_aws())

    # Azure CSV validation
    all_results.extend(validate_azure_csv())

    # Azure Parquet validation
    all_results.extend(validate_azure_parquet())

    report = pd.DataFrame(all_results)

    report.to_csv(
        REPORT_DIR / "validation_report.csv",
        index=False
    )

    successful = (
        report["status"] == "Success"
    ).sum()

    failed = (
        report["status"] == "Failed"
    ).sum()

    print("\n================================")
    print("FINAL VALIDATION SUMMARY")
    print("================================")

    print("Total files checked:", len(report))
    print("Successful:", successful)
    print("Failed:", failed)

    print(
        "Report saved:",
        REPORT_DIR / "validation_report.csv"
    )


if __name__ == "__main__":
    main()
