"""Member 4 - Day 3: create a small sample table in DuckDB and query it."""
import duckdb

con = duckdb.connect()

con.execute("""
    CREATE TABLE sample_costs (
        service_name VARCHAR,
        provider     VARCHAR,
        billed_cost  DOUBLE,
        usage_date   DATE
    )
""")

con.execute("""
    INSERT INTO sample_costs VALUES
        ('Compute',  'AWS',   120.50, '2024-09-01'),
        ('Storage',  'AWS',    45.25, '2024-09-01'),
        ('Compute',  'Azure', 210.00, '2024-09-02'),
        ('Network',  'Azure',  30.75, '2024-09-02'),
        ('Database', 'AWS',    99.99, '2024-09-03')
""")

print("=== sample_costs table ===")
print(con.execute("SELECT * FROM sample_costs").df().to_string(index=False))

print("\nRow count:", con.execute("SELECT COUNT(*) FROM sample_costs").fetchone()[0])
con.close()
