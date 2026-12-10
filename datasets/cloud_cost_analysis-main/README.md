# Cloud Cost & Usage Analysis — 

## Problem Statement

Cloud spend for a mid-size organization grew to **~$926K over 18 months** (Jan 2023 – Jun 2024) with no clear attribution. Finance asked the Data/Platform team to identify what's driving the growth, flag any wasteful or anomalous spend, and produce a report engineering leads could act on to cut costs — without disrupting production.

This project answers that brief end-to-end: from raw billing data to a validated, dollar-quantified list of savings opportunities.

**Headline result:** ~**25.3% of total spend (~$234K)** was identified as addressable waste, concentrated in a small number of specific resources — most notably a persistent pattern of unattended EBS storage volumes in the Platform-DevOps team, independently confirmed through three separate analytical methods.

---

## About the Dataset

Real, granular cloud billing data (team/service/resource-level, with usage and cost broken out) is almost never publicly available — companies don't publish internal spend data. So this project uses a **synthetic dataset, purpose-built to mirror the structure of a real AWS Cost & Usage Report (CUR)**, with realistic scenarios deliberately embedded to simulate common real-world FinOps problems:

- A forgotten, oversized dev instance left running for weeks
- Unattended storage volumes silently accumulating cost month over month
- Legitimate, predictable batch-job cost spikes
- A genuine product-launch traffic spike
- Organic, steady usage growth from a scaling ML workload
- A one-day cost incident from a misconfigured autoscaler

**Dataset shape:** 66,427 rows · 18 months · 5 teams · 8 cloud services (EC2, S3, EBS, RDS, Lambda, CloudFront, Redshift, SageMaker) · 4 regions · 3 environments (prod/staging/dev)

**Columns:** `date`, `team`, `service`, `region`, `resource_id`, `environment`, `instance_type`, `usage_amount`, `unit_cost`, `cost`

---

## Methodology

1. **Data familiarization & cleaning** — validated the `cost = usage_amount × unit_cost` relationship using tolerance-based comparison (not exact equality, which is unreliable for floating-point data); diagnosed structural vs. random missingness in `instance_type`; confirmed no duplicate records.
2. **Business-question-driven EDA** — each question below was answered with a specific, appropriate technique rather than a one-size-fits-all approach.
3. **Resource-level anomaly detection** — flagged resources whose average daily cost sat 2+ standard deviations above their same-service peer group, using duration-normalized cost (not raw totals, which favor long-lived resources regardless of waste).
4. **Time-series anomaly detection** — a rolling 7-day mean/std threshold (shifted to exclude the current day from its own baseline) applied per team+service, to catch sudden cost spikes independent of any single resource's history.
5. **Dollar-impact quantification** — iterated through three methodologies for the final savings estimate, rejecting two along the way (see *Methodology Notes* below) in favor of a properly de-duplicated, peer-comparison-based final figure.

---

## Key Findings

| # | Finding | Detail |
|---|---|---|
| 1 | **Platform-DevOps + EBS is the single largest cost driver** | $231,254 total, and the fastest-growing team/service combination — climbing from ~$8K/month to ~$25K/month over the study period |
| 2 | **Root cause: unattended, accumulating EBS storage volumes** | 20 individual volumes added progressively over time and never removed, totaling **$168,516** — confirmed by three independent methods: total-cost ranking, month-over-month growth analysis, and rolling spike detection (flagged 20 separate times, more than any other team/service pair) |
| 3 | **Platform-DevOps's growth is usage-driven, not price-driven** | +150% cost growth (first 3 months vs. last 3), with usage_amount growing ~6.3%/month vs. unit price growing only ~0.8%/month — confirming more resources are being added, not existing ones getting pricier |
| 4 | **~32% of total spend sits in non-production environments** | Dev + staging combined: $295,378 — a legitimate optimization target, since these environments don't need to run 24/7 the way production does |
| 5 | **us-east-1 is the most-used region, not the most expensive one** | It leads in total cost purely due to hosting the most resources; on a per-resource basis, us-west-2 actually runs higher average costs |
| 6 | **Marketing-Web is the most volatile team; ML-Research is the most predictable** | Coefficient of variation: 0.447 vs. 0.155 — Marketing-Web's volatility traces to a real, time-boxed product-launch traffic spike; ML-Research's stability reflects smooth, gradual SageMaker training growth rather than sudden jumps |
| 7 | **Every team shows a clear weekend cost dip**, and **Data-Analytics shows a consistent month-end spike** | Month-end Redshift cost (avg $26.72/day) vs. non-month-end ($15.30/day) — consistent with scheduled batch ETL jobs |
| 8 | **One forgotten, oversized dev resource identified with high confidence** | An `r5.4xlarge` (the most expensive instance type in the dataset) running continuously in a `dev` environment for 47 days — flagged as the clearest single anomaly in the entire resource-level analysis |
| 9 | **Total addressable savings: ~25.3% ($234,312)** | Combines the confirmed EC2 outliers, a peer-comparison-based dev/staging anomaly set, and the unattended EBS volumes — after removing double-counted overlaps between categories |

---

## Methodology Notes (Iteration & Self-Correction)

A deliberate part of this project was **not accepting the first plausible-looking number** — several early approaches were tested, found flawed, and corrected:

- **Total cost vs. average daily cost for anomaly detection:** ranking resources by raw total cost failed to surface the forgotten instance (it ranked #101 of 183, since it only existed for 47 days). Switching to duration-normalized average daily cost, compared against same-service peers, correctly surfaced it (#1 in its peer group).
- **Waste-ratio threshold:** an initial single global usage threshold produced misleading results, since `usage_amount` is measured in different units per service (hours vs. GB vs. GB-seconds) — it was effectively measuring billing units, not waste. Recomputing the threshold per-service fixed this.
- **Dollar-impact calculation, three iterations:**
  - v1 (39.8%) — invalidated by double-counting resources that satisfied multiple flagging criteria
  - v2 (50.1%) — invalidated by an overly loose "days active > 200" threshold that ended up recapturing nearly the entire dev/staging category rather than isolating true outliers
  - **v3 (25.3%, final)** — used the same peer-comparison method validated elsewhere in the project, with resource sets properly de-duplicated via set union before summing

This iterative correction process is documented in-notebook and is, in itself, a demonstration of applied analytical rigor rather than a detour.

---

## Tools Used

`Python` · `pandas` · `numpy` · `matplotlib` · `seaborn`

## Visualizations

- Team × Month cost heatmap
- Boxplot of average daily cost per resource, by service (log scale)
- Rolling mean ± 2σ band chart, showing a detected single-day cost spike against its "normal range"
- Bar charts: total cost by service, by team

## Files

- `cloud_cost_usage.csv` — the dataset
- `cloud_cost_usage.ipynb` — full analysis notebook

## Business Impact

This analysis identifies a concrete, prioritized action list for engineering leadership: an immediate cleanup target (unattended EBS volumes, ~$168K), a policy-level review (non-prod environment scheduling, ~$295K exposure), and a specific escalation (one forgotten dev instance). Together, addressing the confirmed findings represents a **~25% reduction opportunity** against current cloud spend.
