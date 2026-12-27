from pathlib import Path
import pandas as pd


ROOT = Path(__file__).resolve().parents[2]

SOURCE = ROOT / "datasets" / "application usage" / "application_usage_events.csv"
OUTPUT_DIR = ROOT / "datasets" / "application usage"
REPORT_DIR = ROOT / "reports" / "application_usage"


def main():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    REPORT_DIR.mkdir(parents=True, exist_ok=True)

    required_columns = ["EventDate", "UserID", "Product"]

    df = pd.read_csv(SOURCE, dtype="string")

    if list(df.columns) != required_columns:
        raise ValueError(
            f"Unexpected schema. Expected {required_columns}, got {list(df.columns)}"
        )

    # Normalize whitespace and validate required fields
    for column in required_columns:
        df[column] = df[column].str.strip()

    missing_values = df[required_columns].isna().sum()
    blank_values = {
        col: int(df[col].eq("").sum()) for col in required_columns
    }

    df["EventDate"] = pd.to_datetime(
        df["EventDate"], format="%Y-%m-%d", errors="coerce"
    )

    invalid_dates = int(df["EventDate"].isna().sum())

    if invalid_dates or missing_values.sum() or any(blank_values.values()):
        raise ValueError(
            "Input validation failed. "
            f"Missing values: {missing_values.to_dict()}, "
            f"Blank values: {blank_values}, "
            f"Invalid dates: {invalid_dates}"
        )

    # Audit duplicates without deleting raw source records
    exact_duplicate_rows = int(df.duplicated(required_columns).sum())
    repeated_user_date_rows = int(
        df.duplicated(["EventDate", "UserID"]).sum()
    )

    unique_user_date_product = df.drop_duplicates(
        ["EventDate", "UserID", "Product"]
    )

    # One row per user per day; preserve distinct products
    user_day = (
        unique_user_date_product
        .groupby(["EventDate", "UserID"], as_index=False)
        .agg(
            ProductCount=("Product", "nunique"),
            ProductsUsed=(
                "Product",
                lambda values: "|".join(sorted(set(values)))
            )
        )
        .sort_values(["EventDate", "UserID"])
        .reset_index(drop=True)
    )

    # One row per calendar day; DAU = distinct users
    daily_dau = (
        user_day.groupby("EventDate")
        .agg(DAU=("UserID", "nunique"))
    )

    calendar = pd.date_range(
        df["EventDate"].min(), df["EventDate"].max(), freq="D"
    )

    daily_dau = (
        daily_dau.reindex(calendar, fill_value=0)
        .rename_axis("EventDate")
        .reset_index()
    )
    
    # --------------------------------------------------
    # Actual validation assertions
    # --------------------------------------------------

    # 1. Validate one row per user per day
    user_day_is_unique = not user_day.duplicated(
        subset=["EventDate", "UserID"]
    ).any()

    expected_user_day_count = (
        df[["EventDate", "UserID"]]
        .drop_duplicates()
        .shape[0]
    )

    assert user_day_is_unique, (
        "User-day validation failed: duplicate EventDate + UserID pairs found."
    )

    assert len(user_day) == expected_user_day_count, (
        "User-day validation failed: generated row count does not "
        "match distinct source user-date pairs."
    )

    # 2. Independently calculate DAU directly from source data
    source_dau = (
        df.groupby("EventDate")["UserID"]
        .nunique()
        .reindex(calendar, fill_value=0)
        .rename_axis("EventDate")
        .reset_index(name="DAU")
    )

    # 3. Compare generated DAU against independently calculated source DAU
    dau_matches_source = (
        daily_dau["EventDate"].equals(source_dau["EventDate"])
        and daily_dau["DAU"].equals(source_dau["DAU"])
    )

    assert dau_matches_source, (
        "Daily DAU validation failed: generated DAU does not match "
        "independent source-data aggregation."
    )

    # Validation statuses are recorded only after assertions pass
    user_day_validation = "PASS"
    daily_dau_validation = "PASS"

    print("User-day uniqueness validation: PASS")
    print("Source-to-DAU reconciliation: PASS")

    # Write Parquet outputs
    user_day_path = OUTPUT_DIR / "application_usage_user_day.parquet"
    dau_path = OUTPUT_DIR / "application_usage_dau_daily.parquet"

    user_day.to_parquet(user_day_path, index=False, compression="snappy")
    daily_dau.to_parquet(dau_path, index=False, compression="snappy")

    # Quality report
    quality_metrics = [
        ("source_records", len(df)),
        ("distinct_users", df["UserID"].nunique()),
        ("invalid_dates", invalid_dates),
        ("missing_values", int(missing_values.sum())),
        ("blank_values", sum(blank_values.values())),
        ("exact_duplicate_rows", exact_duplicate_rows),
        ("repeated_user_date_rows", repeated_user_date_rows),
        ("unique_user_date_product_rows", len(unique_user_date_product)),
        ("user_day_records", len(user_day)),
        ("dau_days", len(daily_dau)),
        ("missing_calendar_days", int((daily_dau["DAU"] == 0).sum())),
        ("minimum_dau", int(daily_dau["DAU"].min())),
        ("maximum_dau", int(daily_dau["DAU"].max())),
        ("average_dau", round(daily_dau["DAU"].mean(), 2)),
        ("user_day_validation", user_day_validation),
        ("daily_dau_validation", daily_dau_validation),
    ]

    quality_report = pd.DataFrame(
        quality_metrics, columns=["Metric", "Value"]
    )

    report_path = REPORT_DIR / "application_usage_quality_report.csv"
    quality_report.to_csv(report_path, index=False)

    print("\nAPPLICATION USAGE INGESTION SUCCESSFUL")
    print("--------------------------------------")
    print("Source records:", len(df))
    print("Distinct users:", df["UserID"].nunique())
    print("User-day records:", len(user_day))
    print("DAU days:", len(daily_dau))
    print("Exact duplicate rows:", exact_duplicate_rows)
    print("Repeated user-date rows:", repeated_user_date_rows)
    print("Average DAU:", round(daily_dau["DAU"].mean(), 2))
    print("\nGenerated files:")
    print(user_day_path.relative_to(ROOT))
    print(dau_path.relative_to(ROOT))
    print(report_path.relative_to(ROOT))


if __name__ == "__main__":
    main()
