
from pathlib import Path
import argparse
import pyarrow as pa
import pyarrow.csv as csv
import pyarrow.parquet as pq


# Project root directory
PROJECT_ROOT = Path(__file__).resolve().parents[2]

DEFAULT_INPUT_DIR = PROJECT_ROOT / "datasets" / "azure-billing"
DEFAULT_OUTPUT_DIR = PROJECT_ROOT / "datasets" / "parquet" / "azure"


def convert_csv_to_parquet(input_dir, output_dir, block_size=10 * 1024 * 1024):
    input_dir = Path(input_dir)
    output_dir = Path(output_dir)

    output_dir.mkdir(parents=True, exist_ok=True)

    csv_files = sorted(input_dir.glob("*.csv"))

    if not csv_files:
        print(f"No CSV files found in: {input_dir.resolve()}")
        return

    successful = 0
    failed = 0

    for csv_file in csv_files:
        writer = None

        try:
            output_file = output_dir / f"{csv_file.stem}.parquet"

            reader = csv.open_csv(
                csv_file,
                read_options=csv.ReadOptions(block_size=block_size)
            )

            total_rows = 0

            for batch in reader:
                table = pa.Table.from_batches([batch])

                if writer is None:
                    writer = pq.ParquetWriter(output_file, table.schema)

                writer.write_table(table)
                total_rows += table.num_rows

            if writer is not None:
                writer.close()
                writer = None
            else:
                print(f"Skipped empty CSV: {csv_file.name}")
                continue

            # Verify generated Parquet file
            parquet_file = pq.ParquetFile(output_file)
            verified_rows = parquet_file.metadata.num_rows

            if verified_rows != total_rows:
                raise ValueError("Row count mismatch after conversion")

            print(
                f"Converted: {csv_file.name} | "
                f"Rows: {verified_rows} | "
                f"Output: {output_file}"
            )

            successful += 1

        except Exception as error:
            if writer is not None:
                writer.close()

            print(f"Error processing {csv_file.name}: {error}")
            failed += 1

    print("\nConversion Summary")
    print(f"Successful files: {successful}")
    print(f"Failed files: {failed}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(
        description="Convert Azure billing CSV files to Parquet"
    )

    parser.add_argument(
        "--input-dir",
        default=str(DEFAULT_INPUT_DIR)
    )

    parser.add_argument(
        "--output-dir",
        default=str(DEFAULT_OUTPUT_DIR)
    )

    args = parser.parse_args()

    convert_csv_to_parquet(args.input_dir, args.output_dir)
