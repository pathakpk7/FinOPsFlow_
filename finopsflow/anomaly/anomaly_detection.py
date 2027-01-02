"""
Cloud Cost Anomaly Detection

Aggregates cloud billing records into daily resource-level costs
and prepares historical features for statistical anomaly detection.
"""

import duckdb
from collections import defaultdict, deque
from statistics import mean, pstdev

DATABASE_PATH = "finopsflow/olap/finopsflow.duckdb"


def connect_database():
    """Connect to the existing FinOpsFlow DuckDB database."""
    return duckdb.connect(DATABASE_PATH, read_only=True)


def aggregate_daily_costs(con):
    """
    Aggregate billing records by provider, resource, date and currency.

    Resource IDs are normalized to avoid duplicate identities caused
    by differences in capitalization or surrounding whitespace.
    """

    query = """
        SELECT
            source_provider,
            LOWER(TRIM(resource_id)) AS resource_id,
            charge_date,
            billing_currency,
            SUM(effective_cost) AS daily_cost,
            COUNT(*) AS billing_record_count,
            COUNT(DISTINCT sub_account_id) AS sub_account_count,
            COUNT(DISTINCT LOWER(TRIM(service_name))) AS service_count

        FROM int_cloud_billing

        WHERE NULLIF(TRIM(resource_id), '') IS NOT NULL
          AND TRIM(resource_id) <> '*'
          AND charge_date IS NOT NULL
          AND effective_cost IS NOT NULL

        GROUP BY
            source_provider,
            LOWER(TRIM(resource_id)),
            charge_date,
            billing_currency

        ORDER BY
            source_provider,
            resource_id,
            charge_date
"""

    return con.execute(query).fetchall()
def calculate_historical_features(rows, window=7):
    """
    Calculate historical cost features for each resource.

    The baseline uses only previous observations, excluding
    the current observation to prevent data leakage.
    """

    history = defaultdict(lambda: deque(maxlen=window))
    results = []

    for row in rows:
        (
            provider,
            resource_id,
            charge_date,
            currency,
            daily_cost,
            billing_records,
            sub_account_count,
            service_count
        ) = row

        key = (provider, resource_id, currency)
        previous_costs = list(history[key])

        previous_cost = previous_costs[-1] if previous_costs else None

        eligible = len(previous_costs) >= window

        if eligible:
            baseline_mean = mean(previous_costs)
            baseline_stddev = pstdev(previous_costs)

            if previous_cost is not None and previous_cost != 0:
                percentage_change = (
                    (daily_cost - previous_cost)
                    / abs(previous_cost)
                ) * 100
            else:
                percentage_change = None

            if baseline_stddev > 0:
                z_score = (
                    (daily_cost - baseline_mean) / baseline_stddev
                )
            elif daily_cost == baseline_mean:
                z_score = 0.0
            else:
                z_score = None
        else:
            baseline_mean = None
            baseline_stddev = None
            percentage_change = None
            z_score = None

        results.append({
            "provider": provider,
            "resource_id": resource_id,
            "date": charge_date,
            "currency": currency,
            "actual_cost": daily_cost,
            "previous_observation_cost": previous_cost,
            "baseline_mean": baseline_mean,
            "baseline_stddev": baseline_stddev,
            "percentage_change": percentage_change,
            "z_score": z_score,
            "historical_observations": len(previous_costs),
            "eligible_for_detection": eligible,
            "billing_record_count": billing_records,
            "sub_account_count": sub_account_count,
            "service_count": service_count
        })

        history[key].append(daily_cost)

    return results

def detect_anomalies(rows):
    """
    Detect unusual daily resource costs using historical features
    and configurable statistical and financial materiality thresholds.
    """

    from finopsflow.anomaly.anomaly_config import (
        HISTORY_WINDOW,
        LOW_Z_SCORE,
        MEDIUM_Z_SCORE,
        HIGH_Z_SCORE,
        ZERO_VARIANCE_MIN_PERCENT,
        MIN_PERCENT_DEVIATION,
        MIN_ABSOLUTE_DEVIATION,
        DETECTION_METHOD
    )

    features = calculate_historical_features(
        rows,
        window=HISTORY_WINDOW
    )

    detected = []

    for row in features:
        if not row["eligible_for_detection"]:
            continue

        actual = row["actual_cost"]
        baseline = row["baseline_mean"]
        stddev = row["baseline_stddev"]
        z_score = row["z_score"]

        absolute_deviation = abs(actual - baseline)

        pct_deviation = None

        if baseline != 0:
            pct_deviation = (
                (actual - baseline) / abs(baseline)
            ) * 100

        if actual > baseline:
            direction = "spike"
        elif actual < baseline:
            direction = "drop"
        else:
            direction = "normal"

        score = abs(z_score) if z_score is not None else 0.0

        if stddev == 0:
            if baseline == 0:
                statistical_candidate = actual != 0
            else:
                statistical_candidate = (
                    pct_deviation is not None
                    and abs(pct_deviation) >= ZERO_VARIANCE_MIN_PERCENT
                )
            severity = "high" if statistical_candidate else "normal"

        else:
            statistical_candidate = score >= LOW_Z_SCORE

            if score >= HIGH_Z_SCORE:
                severity = "high"
            elif score >= MEDIUM_Z_SCORE:
                severity = "medium"
            elif score >= LOW_Z_SCORE:
                severity = "low"
            else:
                severity = "normal"

        percentage_candidate = (
            pct_deviation is None
            or abs(pct_deviation) >= MIN_PERCENT_DEVIATION
        )

        material_cost_candidate = (
            absolute_deviation >= MIN_ABSOLUTE_DEVIATION
        )

        is_outlier = (
            statistical_candidate
            and percentage_candidate
            and material_cost_candidate
        )

        if not is_outlier:
            severity = "normal"

        detected.append({
            "date": row["date"].isoformat(),
            "billing_currency": row["currency"],
            "actual_value": actual,
            "billing_record_count": row["billing_record_count"],
            "baseline_mean": baseline,
            "baseline_stddev": stddev,
            "z_score": z_score,
            "pct_deviation": pct_deviation,
            "is_outlier": is_outlier,
            "severity": severity,
            "direction": direction,
            "detection_method": DETECTION_METHOD,
            "provider": row["provider"],
            "resource": row["resource_id"],
            "notification_status": None
        })

    return detected
