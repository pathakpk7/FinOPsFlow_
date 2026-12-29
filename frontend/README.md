# FinOpsFlow Dashboard & Read-Only API

React + Vite + TypeScript + Tailwind CSS + Recharts dashboard connected to a read-only Node.js API serving the existing FinOpsFlow dbt marts from `finopsflow/olap/finopsflow.duckdb`.

## Prerequisites

- Node.js 20+ (verified with Node v24.11.0 / npm 11.6.2)
- Existing DuckDB analytical database at `finopsflow/olap/finopsflow.duckdb`

## 1. Start the Read-Only DuckDB API Server

```powershell
cd api
npm install
npm start
```

The API listens on `http://localhost:8000` by default and opens `../finopsflow/olap/finopsflow.duckdb` strictly with `access_mode: 'READ_ONLY'`.

### API Endpoints Used

| Endpoint | Source dbt Model | Purpose |
|---|---|---|
| `GET /api/health` | `information_schema.tables` | Verifies read-only DuckDB connection and available models |
| `GET /api/dashboard/overview` | `fct_daily_cloud_cost`, `fct_provider_cost`, `fct_daily_active_users`, `fct_cost_per_user` | Executive KPI summary |
| `GET /api/dashboard/daily-cost` | `fct_daily_cloud_cost` | Daily cloud cost series + monthly rollup |
| `GET /api/dashboard/dau` | `fct_daily_active_users` | 365-day DAU series and summary stats |
| `GET /api/dashboard/cpau` | `fct_cost_per_user` | Validated 22-day overlap CPAU metrics & daily ledger |
| `GET /api/dashboard/providers` | `fct_provider_cost` | AWS vs Azure expenditure comparison |
| `GET /api/dashboard/services` | `fct_service_cost` | Service category and service name expenditure |
| `GET /api/dashboard/accounts` | `fct_account_cost` | Billing account and sub-account expenditure |

## 2. Start the React Frontend Dashboard

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`.

### Environment Variables

See `frontend/.env.example`:

- `VITE_API_BASE_URL=http://localhost:8000`

## Notes on Data Accuracy

- FOCUS cloud cost models (`fct_daily_cloud_cost`, `fct_provider_cost`, `fct_service_cost`, `fct_account_cost`) report `billing_currency` (`USD`).
- Unit economics (`fct_cost_per_user`) uses `synthetic_billing.csv` joined with `fct_daily_active_users` for `2025-12-10` to `2025-12-31` (22 days). Its cost unit is unspecified by the source dataset and is never labeled as USD; billing credits are retained separately.
