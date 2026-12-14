from pathlib import Path
import pandas as pd

# Project dataset folder
INPUT_DIR = Path("../../datasets/azure-billing")

# Output folder
OUTPUT_DIR = Path("../../datasets/parquet/azure")

def convert_csv_to_parquet():
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    csv_files = list(INPUT_DIR.glob("*.csv"))

    if not csv_files:
        print(f"No CSV files found in: {INPUT_DIR.resolve()}")
        return

    for csv_file in csv_files:
        try:
            df = pd.read_csv(csv_file)

            output_file = OUTPUT_DIR / f"{csv_file.stem}.parquet"
            df.to_parquet(output_file, index=False)

            print(
                f"Converted: {csv_file.name} | "
                f"Rows: {len(df)} | "
                f"Output: {output_file}"
            )

        except Exception as error:
            print(f"Error processing {csv_file.name}: {error}")

if __name__ == "__main__":
    convert_csv_to_parquet()