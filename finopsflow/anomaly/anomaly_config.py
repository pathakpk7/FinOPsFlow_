"""
Configuration for cloud cost anomaly detection.
"""

# Number of previous observations required for a baseline.
HISTORY_WINDOW = 7

# Statistical severity thresholds based on absolute z-score.
LOW_Z_SCORE = 2.0
MEDIUM_Z_SCORE = 2.5
HIGH_Z_SCORE = 3.0

# Minimum percentage deviation for zero-variance baselines.
ZERO_VARIANCE_MIN_PERCENT = 20.0

# Detection method identifier for API responses.
DETECTION_METHOD = "rolling_z_score"

# Minimum deviation required for an alert.
MIN_PERCENT_DEVIATION = 20.0
MIN_ABSOLUTE_DEVIATION = 1.0
