# FinOpsFlow - Cloud Cost Anomaly Synthetic Dataset

Generated from the `data_generator.py` logic in JithinKM/GoogleAIAgents.

## Files
- `synthetic_billing.csv`: 10,950 daily billing rows (365 days x 30 projects).
- `synthetic_metrics.jsonl`: 1,460 daily CPU metric records (365 days x 4 instances).
- `assets.json`: 4 sample cloud asset records.

## Important
These are synthetic data, not real customer billing records. The generator injects cost spikes
(batch/release/incident patterns) and generates CPU metrics. The source does not provide
explicit row-level anomaly labels, so do not treat every spike as a labelled ground-truth anomaly.

## Main billing columns
project_id, usage_start_time, service, sku, region, cost, credits, instance

## Main metrics fields
timestamp, instance, cpu_util, region

## Source
https://github.com/JithinKM/GoogleAIAgents
File: `agent-server/data_generator.py`

No Gemini API key or Kaggle secret is needed to generate these files.
