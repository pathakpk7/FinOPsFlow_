import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { DuckDBInstance } from '@duckdb/node-api';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 8000);
const DB_FILENAME = process.env.VERCEL ? 'finopsflow.vercel.duckdb' : 'finopsflow.duckdb';
const CANDIDATE_DB_PATHS = [
  path.resolve(__dirname, `../finopsflow/olap/${DB_FILENAME}`),
  path.resolve(process.cwd(), `finopsflow/olap/${DB_FILENAME}`),
  path.resolve(__dirname, '../finopsflow/olap/finopsflow.duckdb'),
  path.resolve(process.cwd(), 'finopsflow/olap/finopsflow.duckdb'),
];
const DEFAULT_DB_PATH =
  CANDIDATE_DB_PATHS.find((candidate) => fs.existsSync(candidate)) ?? CANDIDATE_DB_PATHS[0];
const DB_PATH = process.env.FINOPSFLOW_DUCKDB_PATH
  ? path.resolve(process.env.FINOPSFLOW_DUCKDB_PATH)
  : DEFAULT_DB_PATH;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

let dbInstancePromise = null;

async function getDbInstance() {
  if (!dbInstancePromise) {
    dbInstancePromise = DuckDBInstance.create(DB_PATH, { access_mode: 'READ_ONLY' });
  }
  return dbInstancePromise;
}

/**
 * Execute a read-only SQL query against DuckDB and return normalized JSON objects.
 */
async function queryAll(sql, params = {}) {
  const instance = await getDbInstance();
  const connection = await instance.connect();
  try {
    const reader =
      Object.keys(params).length > 0
        ? await connection.run(sql, params)
        : await connection.run(sql);
    return await reader.getRowObjectsJson();
  } finally {
    connection.closeSync();
  }
}

function toNumber(value) {
  if (value === null || value === undefined) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function parseDateParam(value, name) {
  if (value === undefined || value === null || value === '') return null;
  const trimmed = String(value).trim();
  if (!ISO_DATE_RE.test(trimmed)) {
    const err = new Error(`Invalid ${name}: expected YYYY-MM-DD format.`);
    err.status = 400;
    throw err;
  }
  return trimmed;
}

function buildDateFilter(column, startDate, endDate, params) {
  const clauses = [];
  if (startDate) {
    params.start_date = startDate;
    clauses.push(`${column} >= CAST($start_date AS DATE)`);
  }
  if (endDate) {
    params.end_date = endDate;
    clauses.push(`${column} <= CAST($end_date AS DATE)`);
  }
  return clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
}

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res, next) => {
  try {
    const tables = await queryAll(
      `SELECT table_name
       FROM information_schema.tables
       WHERE table_schema = 'main'
       ORDER BY table_name`
    );
    res.json({
      status: 'ok',
      mode: 'READ_ONLY',
      database: path.basename(DB_PATH),
      models_available: tables.map((t) => t.table_name),
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/overview', async (req, res, next) => {
  try {
    const startDate = parseDateParam(req.query.start_date, 'start_date');
    const endDate = parseDateParam(req.query.end_date, 'end_date');

    const costParams = {};
    const costWhere = buildDateFilter('charge_date', startDate, endDate, costParams);

    const dauParams = {};
    const dauWhere = buildDateFilter('activity_date', startDate, endDate, dauParams);

    const cpauParams = {};
    const cpauWhere = buildDateFilter('usage_date', startDate, endDate, cpauParams);

    const [costSummaryRows, currencyRows, providerRows, dauSummaryRows, cpauSummaryRows] =
      await Promise.all([
        queryAll(
          `SELECT
             COALESCE(SUM(total_billed_cost), 0) AS total_billed_cost,
             COALESCE(SUM(total_effective_cost), 0) AS total_effective_cost,
             SUM(total_list_cost) AS total_list_cost,
             COALESCE(SUM(billing_record_count), 0) AS total_billing_records,
             MIN(charge_date)::VARCHAR AS min_date,
             MAX(charge_date)::VARCHAR AS max_date,
             COUNT(DISTINCT charge_date) AS active_days
           FROM fct_daily_cloud_cost
           ${costWhere}`,
          costParams
        ),
        queryAll(
          `SELECT DISTINCT billing_currency
           FROM fct_daily_cloud_cost
           ${costWhere}`,
          costParams
        ),
        queryAll(
          `SELECT COUNT(DISTINCT source_provider) AS provider_count
           FROM fct_provider_cost`
        ),
        queryAll(
          `SELECT
             COUNT(*) AS total_days,
             COALESCE(SUM(daily_active_users), 0) AS total_active_user_days,
             AVG(daily_active_users) AS average_dau,
             MIN(daily_active_users) AS min_dau,
             MAX(daily_active_users) AS max_dau,
             MIN(activity_date)::VARCHAR AS min_date,
             MAX(activity_date)::VARCHAR AS max_date
           FROM fct_daily_active_users
           ${dauWhere}`,
          dauParams
        ),
        queryAll(
          `SELECT
             COUNT(*) AS overlap_days,
             COALESCE(SUM(total_cost), 0) AS total_cost,
             COALESCE(SUM(total_credits), 0) AS total_credits,
             COALESCE(SUM(billing_record_count), 0) AS billing_record_count,
             COALESCE(SUM(daily_active_users), 0) AS total_active_user_days,
             AVG(daily_active_users) AS average_dau,
             MIN(daily_active_users) AS min_dau,
             MAX(daily_active_users) AS max_dau,
             SUM(total_cost) / NULLIF(SUM(daily_active_users), 0) AS weighted_cpau,
             AVG(cost_per_active_user) AS average_daily_cpau,
             MIN(usage_date)::VARCHAR AS min_date,
             MAX(usage_date)::VARCHAR AS max_date
           FROM fct_cost_per_user
           ${cpauWhere}`,
          cpauParams
        ),
      ]);

    const costSummary = costSummaryRows[0] || {};
    const dauSummary = dauSummaryRows[0] || {};
    const cpauSummary = cpauSummaryRows[0] || {};
    const currencies = currencyRows.map((r) => r.billing_currency).filter(Boolean);

    res.json({
      cloud_cost: {
        total_billed_cost: toNumber(costSummary.total_billed_cost),
        total_effective_cost: toNumber(costSummary.total_effective_cost),
        total_list_cost: toNumber(costSummary.total_list_cost),
        total_billing_records: toNumber(costSummary.total_billing_records) ?? 0,
        active_days: toNumber(costSummary.active_days) ?? 0,
        billing_currency: currencies.length === 1 ? currencies[0] : null,
        currencies,
        provider_count: toNumber(providerRows[0]?.provider_count) ?? 0,
        date_range: {
          min_date: costSummary.min_date || null,
          max_date: costSummary.max_date || null,
        },
      },
      dau: {
        total_days: toNumber(dauSummary.total_days) ?? 0,
        total_active_user_days: toNumber(dauSummary.total_active_user_days) ?? 0,
        average_dau: toNumber(dauSummary.average_dau),
        min_dau: toNumber(dauSummary.min_dau),
        max_dau: toNumber(dauSummary.max_dau),
        date_range: {
          min_date: dauSummary.min_date || null,
          max_date: dauSummary.max_date || null,
        },
      },
      unit_economics: {
        overlap_days: toNumber(cpauSummary.overlap_days) ?? 0,
        total_shared_cost: toNumber(cpauSummary.total_cost),
        total_credits: toNumber(cpauSummary.total_credits),
        billing_record_count: toNumber(cpauSummary.billing_record_count) ?? 0,
        total_active_user_days: toNumber(cpauSummary.total_active_user_days) ?? 0,
        average_dau: toNumber(cpauSummary.average_dau),
        min_dau: toNumber(cpauSummary.min_dau),
        max_dau: toNumber(cpauSummary.max_dau),
        weighted_cpau: toNumber(cpauSummary.weighted_cpau),
        average_daily_cpau: toNumber(cpauSummary.average_daily_cpau),
        currency: null,
        cost_unit: 'Unspecified by source dataset',
        date_range: {
          min_date: cpauSummary.min_date || null,
          max_date: cpauSummary.max_date || null,
        },
      },
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/daily-cost', async (req, res, next) => {
  try {
    const startDate = parseDateParam(req.query.start_date, 'start_date');
    const endDate = parseDateParam(req.query.end_date, 'end_date');

    const params = {};
    const whereClause = buildDateFilter('charge_date', startDate, endDate, params);

    const [dailyRows, monthlyRows, boundsRows, providerDailyRows] = await Promise.all([
      queryAll(
        `SELECT
           charge_date::VARCHAR AS charge_date,
           billing_currency,
           total_billed_cost,
           total_effective_cost,
           total_list_cost,
           billing_record_count,
           provider_count
         FROM fct_daily_cloud_cost
         ${whereClause}
         ORDER BY charge_date ASC, billing_currency ASC`,
        params
      ),
      queryAll(
        `SELECT
           strftime(DATE_TRUNC('month', charge_date), '%Y-%m') AS month,
           billing_currency,
           SUM(total_billed_cost) AS total_billed_cost,
           SUM(total_effective_cost) AS total_effective_cost,
           SUM(total_list_cost) AS total_list_cost,
           SUM(billing_record_count) AS billing_record_count,
           COUNT(*) AS active_days
         FROM fct_daily_cloud_cost
         ${whereClause}
         GROUP BY 1, 2
         ORDER BY 1 ASC, 2 ASC`,
        params
      ),
      queryAll(
        `SELECT
           MIN(charge_date)::VARCHAR AS min_date,
           MAX(charge_date)::VARCHAR AS max_date
         FROM fct_daily_cloud_cost`
      ),
      queryAll(
        `SELECT
           source_provider,
           charge_date::VARCHAR AS charge_date,
           billing_currency,
           SUM(billed_cost) AS total_billed_cost,
           SUM(effective_cost) AS total_effective_cost,
           SUM(list_cost) AS total_list_cost,
           COUNT(*) AS billing_record_count
         FROM int_cloud_billing
         ${whereClause}
         GROUP BY 1, 2, 3
         ORDER BY 1 ASC, 2 ASC`,
        params
      ),
    ]);

    const byProvider = { AWS: [], Azure: [] };
    for (const row of providerDailyRows) {
      const normalized = {
        source_provider: row.source_provider,
        charge_date: row.charge_date,
        billing_currency: row.billing_currency,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
      };
      if (row.source_provider === 'AWS') {
        byProvider.AWS.push(normalized);
      } else if (row.source_provider === 'Azure') {
        byProvider.Azure.push(normalized);
      }
    }

    res.json({
      date_bounds: {
        min_date: boundsRows[0]?.min_date || null,
        max_date: boundsRows[0]?.max_date || null,
      },
      daily: dailyRows.map((row) => ({
        charge_date: row.charge_date,
        billing_currency: row.billing_currency,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
        provider_count: toNumber(row.provider_count) ?? 0,
      })),
      monthly: monthlyRows.map((row) => ({
        month: row.month,
        billing_currency: row.billing_currency,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
        active_days: toNumber(row.active_days) ?? 0,
      })),
      by_provider: byProvider,
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/dau', async (req, res, next) => {
  try {
    const startDate = parseDateParam(req.query.start_date, 'start_date');
    const endDate = parseDateParam(req.query.end_date, 'end_date');

    const params = {};
    const whereClause = buildDateFilter('activity_date', startDate, endDate, params);

    const [records, summaryRows, boundsRows, productRows, multiProductRows] = await Promise.all([
      queryAll(
        `SELECT
           activity_date::VARCHAR AS activity_date,
           daily_active_users
         FROM fct_daily_active_users
         ${whereClause}
         ORDER BY activity_date ASC`,
        params
      ),
      queryAll(
        `SELECT
           COUNT(*) AS total_days,
           COALESCE(SUM(daily_active_users), 0) AS total_active_user_days,
           AVG(daily_active_users) AS average_dau,
           MIN(daily_active_users) AS min_dau,
           MAX(daily_active_users) AS max_dau
         FROM fct_daily_active_users
         ${whereClause}`,
        params
      ),
      queryAll(
        `SELECT
           MIN(activity_date)::VARCHAR AS min_date,
           MAX(activity_date)::VARCHAR AS max_date
         FROM fct_daily_active_users`
      ),
      queryAll(
        `SELECT
           products_used,
           COUNT(*) AS user_day_count
         FROM stg_application_usage_user_day
         ${whereClause}
         GROUP BY 1
         ORDER BY 2 DESC
         LIMIT 10`,
        params
      ),
      queryAll(
        `WITH bucket_stats AS (
           SELECT
             product_count,
             COUNT(*) AS user_day_count,
             COUNT(DISTINCT user_id) AS distinct_users,
             COUNT(DISTINCT activity_date) AS active_days
           FROM stg_application_usage_user_day
           ${whereClause}
           GROUP BY 1
         ),
         combo_ranks AS (
           SELECT
             product_count,
             products_used,
             COUNT(*) AS combo_count,
             ROW_NUMBER() OVER (PARTITION BY product_count ORDER BY COUNT(*) DESC, products_used ASC) AS rn
           FROM stg_application_usage_user_day
           ${whereClause}
           GROUP BY 1, 2
         )
         SELECT
           b.product_count,
           b.user_day_count,
           b.distinct_users,
           b.active_days,
           c.products_used AS top_combination,
           c.combo_count AS top_combination_count
         FROM bucket_stats b
         LEFT JOIN combo_ranks c
           ON b.product_count = c.product_count AND c.rn = 1
         ORDER BY b.product_count ASC`,
        params
      ),
    ]);

    const summary = summaryRows[0] || {};
    res.json({
      date_bounds: {
        min_date: boundsRows[0]?.min_date || null,
        max_date: boundsRows[0]?.max_date || null,
      },
      summary: {
        total_days: toNumber(summary.total_days) ?? 0,
        total_active_user_days: toNumber(summary.total_active_user_days) ?? 0,
        average_dau: toNumber(summary.average_dau),
        min_dau: toNumber(summary.min_dau),
        max_dau: toNumber(summary.max_dau),
      },
      records: records.map((row) => ({
        activity_date: row.activity_date,
        daily_active_users: toNumber(row.daily_active_users) ?? 0,
      })),
      product_mix: productRows.map((row) => ({
        products_used: row.products_used,
        user_day_count: toNumber(row.user_day_count) ?? 0,
      })),
      multi_product_counts: multiProductRows.map((row) => ({
        product_count: toNumber(row.product_count) ?? 0,
        user_day_count: toNumber(row.user_day_count) ?? 0,
        distinct_users: toNumber(row.distinct_users) ?? 0,
        active_days: toNumber(row.active_days) ?? 0,
        top_combination: row.top_combination || null,
        top_combination_count: toNumber(row.top_combination_count) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/cpau', async (req, res, next) => {
  try {
    const startDate = parseDateParam(req.query.start_date, 'start_date');
    const endDate = parseDateParam(req.query.end_date, 'end_date');

    const params = {};
    const whereClause = buildDateFilter('usage_date', startDate, endDate, params);

    const [records, summaryRows, boundsRows, serviceRows, regionRows] = await Promise.all([
      queryAll(
        `SELECT
           usage_date::VARCHAR AS usage_date,
           total_cost,
           total_credits,
           billing_record_count,
           daily_active_users,
           cost_per_active_user
         FROM fct_cost_per_user
         ${whereClause}
         ORDER BY usage_date ASC`,
        params
      ),
      queryAll(
        `SELECT
           COUNT(*) AS overlap_days,
           COALESCE(SUM(total_cost), 0) AS total_cost,
           COALESCE(SUM(total_credits), 0) AS total_credits,
           COALESCE(SUM(billing_record_count), 0) AS billing_record_count,
           COALESCE(SUM(daily_active_users), 0) AS total_active_user_days,
           AVG(daily_active_users) AS average_dau,
           MIN(daily_active_users) AS min_dau,
           MAX(daily_active_users) AS max_dau,
           SUM(total_cost) / NULLIF(SUM(daily_active_users), 0) AS weighted_cpau,
           AVG(cost_per_active_user) AS average_daily_cpau
         FROM fct_cost_per_user
         ${whereClause}`,
        params
      ),
      queryAll(
        `SELECT
           MIN(usage_date)::VARCHAR AS min_date,
           MAX(usage_date)::VARCHAR AS max_date
         FROM fct_cost_per_user`
      ),
      queryAll(
        `SELECT
           service,
           COUNT(*) AS billing_record_count,
           SUM(cost) AS total_cost,
           SUM(credits) AS total_credits
         FROM stg_synthetic_billing
         ${whereClause}
         GROUP BY 1
         ORDER BY 3 DESC`,
        params
      ),
      queryAll(
        `SELECT
           region,
           COUNT(*) AS billing_record_count,
           SUM(cost) AS total_cost,
           SUM(credits) AS total_credits
         FROM stg_synthetic_billing
         ${whereClause}
         GROUP BY 1
         ORDER BY 3 DESC`,
        params
      ),
    ]);

    const summary = summaryRows[0] || {};
    res.json({
      metadata: {
        currency: null,
        cost_unit: 'Unspecified by source dataset',
        credits_retained_separately: true,
        note: 'Derived from fct_cost_per_user (synthetic billing overlap with validated DAU). Source dataset does not specify a currency unit.',
      },
      date_bounds: {
        min_date: boundsRows[0]?.min_date || null,
        max_date: boundsRows[0]?.max_date || null,
      },
      summary: {
        overlap_days: toNumber(summary.overlap_days) ?? 0,
        total_cost: toNumber(summary.total_cost),
        total_credits: toNumber(summary.total_credits),
        billing_record_count: toNumber(summary.billing_record_count) ?? 0,
        total_active_user_days: toNumber(summary.total_active_user_days) ?? 0,
        average_dau: toNumber(summary.average_dau),
        min_dau: toNumber(summary.min_dau),
        max_dau: toNumber(summary.max_dau),
        weighted_cpau: toNumber(summary.weighted_cpau),
        average_daily_cpau: toNumber(summary.average_daily_cpau),
      },
      records: records.map((row) => ({
        usage_date: row.usage_date,
        total_cost: toNumber(row.total_cost),
        total_credits: toNumber(row.total_credits),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
        daily_active_users: toNumber(row.daily_active_users) ?? 0,
        cost_per_active_user: toNumber(row.cost_per_active_user),
      })),
      by_service: serviceRows.map((row) => ({
        service: row.service,
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
        total_cost: toNumber(row.total_cost),
        total_credits: toNumber(row.total_credits),
      })),
      by_region: regionRows.map((row) => ({
        region: row.region,
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
        total_cost: toNumber(row.total_cost),
        total_credits: toNumber(row.total_credits),
      })),
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/providers', async (_req, res, next) => {
  try {
    const [rows, chargeRows, awsServiceRows, azureServiceRows] = await Promise.all([
      queryAll(
        `SELECT
           source_provider,
           provider_name,
           billing_currency,
           total_billed_cost,
           total_effective_cost,
           total_list_cost,
           billing_record_count,
           billing_account_count,
           service_count
         FROM fct_provider_cost
         ORDER BY total_effective_cost DESC, source_provider ASC`
      ),
      queryAll(
        `SELECT
           source_provider,
           charge_category,
           COUNT(*) AS record_count,
           SUM(billed_cost) AS total_billed_cost,
           SUM(effective_cost) AS total_effective_cost,
           SUM(list_cost) AS total_list_cost
         FROM int_cloud_billing
         GROUP BY 1, 2
         ORDER BY 1 ASC, 3 DESC`
      ),
      queryAll(
        `SELECT
           service_name,
           COALESCE(NULLIF(TRIM(service_category), ''), 'Uncategorized') AS service_category,
           billing_currency,
           total_billed_cost,
           total_effective_cost,
           total_list_cost,
           billing_record_count
         FROM fct_service_cost
         WHERE source_provider = 'AWS'
         ORDER BY total_list_cost DESC NULLS LAST, billing_record_count DESC`
      ),
      queryAll(
        `SELECT
           service_name,
           COALESCE(NULLIF(TRIM(service_category), ''), 'Uncategorized') AS service_category,
           billing_currency,
           total_billed_cost,
           total_effective_cost,
           total_list_cost,
           billing_record_count
         FROM fct_service_cost
         WHERE source_provider = 'Azure'
         ORDER BY total_effective_cost DESC, billing_record_count DESC`
      ),
    ]);

    res.json({
      records: rows.map((row) => ({
        source_provider: row.source_provider,
        provider_name: row.provider_name,
        billing_currency: row.billing_currency,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
        billing_account_count: toNumber(row.billing_account_count) ?? 0,
        service_count: toNumber(row.service_count) ?? 0,
      })),
      charge_categories: chargeRows.map((row) => ({
        source_provider: row.source_provider,
        charge_category: row.charge_category,
        record_count: toNumber(row.record_count) ?? 0,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
      })),
      aws_services: awsServiceRows.map((row) => ({
        service_name: row.service_name,
        service_category: row.service_category,
        billing_currency: row.billing_currency,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
      })),
      azure_services: azureServiceRows.map((row) => ({
        service_name: row.service_name,
        service_category: row.service_category,
        billing_currency: row.billing_currency,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/services', async (req, res, next) => {
  try {
    const provider = req.query.provider ? String(req.query.provider).trim() : null;
    const category = req.query.category ? String(req.query.category).trim() : null;

    const params = {};
    const clauses = [];
    if (provider) {
      params.provider = provider;
      clauses.push('source_provider = $provider');
    }
    if (category) {
      params.category = category;
      clauses.push("COALESCE(NULLIF(TRIM(service_category), ''), 'Uncategorized') = $category");
    }
    const whereClause = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';

    const [rows, filters] = await Promise.all([
      queryAll(
        `SELECT
           source_provider,
           provider_name,
           billing_currency,
           NULLIF(TRIM(service_category), '') AS service_category,
           service_name,
           total_billed_cost,
           total_effective_cost,
           total_list_cost,
           billing_record_count,
           billing_account_count,
           resource_count
         FROM fct_service_cost
         ${whereClause}
         ORDER BY total_effective_cost DESC, service_name ASC`,
        params
      ),
      queryAll(
        `SELECT DISTINCT
           source_provider,
           COALESCE(NULLIF(TRIM(service_category), ''), 'Uncategorized') AS service_category
         FROM fct_service_cost
         ORDER BY source_provider, service_category`
      ),
    ]);

    const providers = [...new Set(filters.map((f) => f.source_provider).filter(Boolean))];
    const categories = [...new Set(filters.map((f) => f.service_category).filter(Boolean))];

    res.json({
      filters: { providers, categories },
      records: rows.map((row) => ({
        source_provider: row.source_provider,
        provider_name: row.provider_name,
        billing_currency: row.billing_currency,
        service_category: row.service_category || 'Uncategorized',
        service_name: row.service_name,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
        billing_account_count: toNumber(row.billing_account_count) ?? 0,
        resource_count: toNumber(row.resource_count) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/resources', async (req, res, next) => {
  try {
    const startDate = parseDateParam(req.query.start_date, 'start_date');
    const endDate = parseDateParam(req.query.end_date, 'end_date');

    if (startDate && endDate && startDate > endDate) {
      const err = new Error('start_date cannot be after end_date.');
      err.status = 400;
      throw err;
    }

    const provider = req.query.provider
      ? String(req.query.provider).trim()
      : null;
    const category = req.query.category
      ? String(req.query.category).trim()
      : null;
    const billingAccount = req.query.billing_account_id
      ? String(req.query.billing_account_id).trim()
      : null;
    const subAccount = req.query.sub_account_id
      ? String(req.query.sub_account_id).trim()
      : null;
    const serviceName = req.query.service_name
      ? String(req.query.service_name).trim()
      : null;
    const resourceId = req.query.resource_id
      ? String(req.query.resource_id).trim()
      : null;

    const params = {};
    const clauses = [];

    const dateClause = buildDateFilter(
      'charge_date',
      startDate,
      endDate,
      params
    );

    if (dateClause) {
      clauses.push(dateClause.replace(/^WHERE\s+/i, ''));
    }

    if (provider) {
      params.provider = provider;
      clauses.push('source_provider = $provider');
    }

    if (category) {
      params.category = category;
      clauses.push(
        "COALESCE(NULLIF(TRIM(service_category), ''), 'Uncategorized') = $category"
      );
    }

    if (billingAccount) {
      params.billing_account = billingAccount;
      clauses.push('billing_account_id = $billing_account');
    }

    if (subAccount) {
      params.sub_account = subAccount;
      clauses.push('sub_account_id = $sub_account');
    }

    if (serviceName) {
      params.service_name = serviceName;
      clauses.push('service_name = $service_name');
    }

    if (resourceId) {
      params.resource_id = resourceId;
      clauses.push('resource_id = $resource_id');
    }

    const whereClause = clauses.length
      ? `WHERE ${clauses.join(' AND ')}`
      : '';

    const [rows, filterRows] = await Promise.all([
      queryAll(
        `SELECT
           charge_date,
           source_provider,
           provider_name,
           billing_account_id,
           sub_account_id,
           resource_id,
           COALESCE(NULLIF(TRIM(service_category), ''), 'Uncategorized') AS service_category,
           service_name,
           billing_currency,
           total_billed_cost,
           total_effective_cost,
           total_list_cost,
           billing_record_count
         FROM fct_resource_cost
         ${whereClause}
         ORDER BY total_effective_cost DESC, charge_date DESC`,
        params
      ),
      queryAll(
        `SELECT DISTINCT
           source_provider,
           COALESCE(NULLIF(TRIM(service_category), ''), 'Uncategorized') AS service_category,
           billing_account_id,
           sub_account_id
         FROM fct_resource_cost
         ORDER BY source_provider, service_category`
      ),
    ]);

    res.json({
      filters: {
        providers: [...new Set(filterRows.map((r) => r.source_provider).filter(Boolean))],
        categories: [...new Set(filterRows.map((r) => r.service_category).filter(Boolean))],
        billing_accounts: [...new Set(filterRows.map((r) => r.billing_account_id).filter(Boolean))],
        sub_accounts: [...new Set(filterRows.map((r) => r.sub_account_id).filter(Boolean))],
      },
      total_records: rows.length,
      records: rows.map((row) => ({
        charge_date: row.charge_date,
        source_provider: row.source_provider,
        provider_name: row.provider_name,
        billing_account_id: row.billing_account_id,
        sub_account_id: row.sub_account_id,
        resource_id: row.resource_id,
        service_category: row.service_category || 'Uncategorized',
        service_name: row.service_name,
        billing_currency: row.billing_currency,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/accounts', async (req, res, next) => {
  try {
    const provider = req.query.provider ? String(req.query.provider).trim() : null;
    const params = {};
    const whereClause = provider ? 'WHERE source_provider = $provider' : '';
    if (provider) params.provider = provider;

    const rows = await queryAll(
      `SELECT
         source_provider,
         provider_name,
         billing_account_id,
         sub_account_id,
         billing_currency,
         total_billed_cost,
         total_effective_cost,
         total_list_cost,
         billing_record_count,
         service_count,
         resource_count
       FROM fct_account_cost
       ${whereClause}
       ORDER BY total_effective_cost DESC, billing_account_id ASC`,
      params
    );

    res.json({
      records: rows.map((row) => ({
        source_provider: row.source_provider,
        provider_name: row.provider_name,
        billing_account_id: row.billing_account_id,
        sub_account_id: row.sub_account_id,
        billing_currency: row.billing_currency,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
        service_count: toNumber(row.service_count) ?? 0,
        resource_count: toNumber(row.resource_count) ?? 0,
      })),
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/charge-breakdown', async (_req, res, next) => {
  try {
    const [categoryRows, costCenterRows, resourceGroupRows] = await Promise.all([
      queryAll(
        `SELECT
           source_provider,
           charge_category,
           billing_currency,
           COUNT(*) AS record_count,
           SUM(billed_cost) AS total_billed_cost,
           SUM(effective_cost) AS total_effective_cost,
           SUM(list_cost) AS total_list_cost
         FROM int_cloud_billing
         GROUP BY 1, 2, 3
         ORDER BY 4 DESC`
      ),
      queryAll(
        `SELECT
           COALESCE(NULLIF(TRIM(cost_center), ''), 'Unassigned') AS cost_center,
           billing_currency,
           COUNT(*) AS record_count,
           SUM(effective_cost) AS total_effective_cost
         FROM int_cloud_billing
         GROUP BY 1, 2
         ORDER BY 4 DESC`
      ),
      queryAll(
        `SELECT
           COALESCE(NULLIF(TRIM(resource_group_name), ''), 'Unassigned') AS resource_group_name,
           billing_currency,
           COUNT(*) AS record_count,
           SUM(effective_cost) AS total_effective_cost
         FROM int_cloud_billing
         GROUP BY 1, 2
         ORDER BY 4 DESC
         LIMIT 12`
      ),
    ]);

    res.json({
      charge_categories: categoryRows.map((row) => ({
        source_provider: row.source_provider,
        charge_category: row.charge_category,
        billing_currency: row.billing_currency,
        record_count: toNumber(row.record_count) ?? 0,
        total_billed_cost: toNumber(row.total_billed_cost),
        total_effective_cost: toNumber(row.total_effective_cost),
        total_list_cost: toNumber(row.total_list_cost),
      })),
      cost_centers: costCenterRows.map((row) => ({
        cost_center: row.cost_center,
        billing_currency: row.billing_currency,
        record_count: toNumber(row.record_count) ?? 0,
        total_effective_cost: toNumber(row.total_effective_cost),
      })),
      resource_groups: resourceGroupRows.map((row) => ({
        resource_group_name: row.resource_group_name,
        billing_currency: row.billing_currency,
        record_count: toNumber(row.record_count) ?? 0,
        total_effective_cost: toNumber(row.total_effective_cost),
      })),
    });
  } catch (err) {
    next(err);
  }
});

function classifyAnomalySeverity(zScore) {
  const absZ = Math.abs(toNumber(zScore) ?? 0);
  if (absZ >= 3.0) return 'critical';
  if (absZ >= 2.2) return 'high';
  if (absZ >= 1.5) return 'medium';
  if (absZ >= 1.0) return 'low';
  return 'normal';
}

function classifyAnomalyDirection(zScore) {
  const z = toNumber(zScore) ?? 0;
  if (Math.abs(z) < 1.5) return 'normal';
  return z > 0 ? 'spike' : 'drop';
}

function shortSubAccountLabel(provider, subAccountId) {
  const raw = String(subAccountId || '').trim();
  if (!raw || raw === 'Billing-Account-Level') return `${provider}: Billing Level`;
  const parts = raw.split('/').filter(Boolean);
  const tail = parts[parts.length - 1] || raw;
  if (tail.length <= 12) return `${provider}: ${tail}`;
  return `${provider}: …${tail.slice(-8)}`;
}

function shortResourceLabel(resourceId) {
  const raw = String(resourceId || '').trim();
  if (!raw) return 'Unspecified Resource';
  const parts = raw.split('/').filter(Boolean);
  const tail = parts[parts.length - 1] || raw;
  return tail.length > 32 ? `${tail.slice(0, 29)}…` : tail;
}

app.get('/api/dashboard/cost-flow', async (req, res, next) => {
  try {
    const startDate = parseDateParam(req.query.start_date, 'start_date');
    const endDate = parseDateParam(req.query.end_date, 'end_date');
    const metricParam = String(req.query.metric || 'effective_cost').trim();
    const ALLOWED_METRICS = {
      effective_cost: 'effective_cost',
      billed_cost: 'billed_cost',
      list_cost: 'list_cost',
    };
    const metricCol = ALLOWED_METRICS[metricParam];
    if (!metricCol) {
      const err = new Error('Invalid metric: expected effective_cost, billed_cost, or list_cost.');
      err.status = 400;
      throw err;
    }

    const viewParam = String(req.query.view || 'hierarchy').trim();
    const view = viewParam === 'resource' ? 'resource' : 'hierarchy';
    const topAccounts = Math.min(10, Math.max(3, Number(req.query.top_accounts || 6)));
    const topCategories = Math.min(12, Math.max(3, Number(req.query.top_categories || 7)));
    const topServices = Math.min(14, Math.max(4, Number(req.query.top_services || 8)));
    const topResources = Math.min(14, Math.max(4, Number(req.query.top_resources || 8)));

    const params = {};
    const dateWhere = buildDateFilter('charge_date', startDate, endDate, params);

    const [totalsRows, currencyRows, flowRows] = await Promise.all([
      queryAll(
        `SELECT
           COALESCE(SUM(${metricCol}), 0) AS net_total_cost,
           COALESCE(SUM(CASE WHEN ${metricCol} > 0 THEN ${metricCol} ELSE 0 END), 0) AS positive_total_cost,
           COALESCE(SUM(CASE WHEN ${metricCol} < 0 THEN ${metricCol} ELSE 0 END), 0) AS negative_total_cost,
           COUNT(*) AS total_records,
           SUM(CASE WHEN ${metricCol} > 0 THEN 1 ELSE 0 END) AS positive_records,
           SUM(CASE WHEN ${metricCol} < 0 THEN 1 ELSE 0 END) AS negative_records,
           MIN(charge_date)::VARCHAR AS min_date,
           MAX(charge_date)::VARCHAR AS max_date
         FROM int_cloud_billing
         ${dateWhere}`,
        params
      ),
      queryAll(
        `SELECT DISTINCT billing_currency
         FROM int_cloud_billing
         ${dateWhere}`,
        params
      ),
      queryAll(
        `SELECT
           COALESCE(NULLIF(TRIM(source_provider), ''), 'Unknown Provider') AS source_provider,
           COALESCE(NULLIF(TRIM(sub_account_id), ''), 'Unspecified Account') AS sub_account_id,
           COALESCE(NULLIF(TRIM(service_category), ''), 'Uncategorized') AS service_category,
           COALESCE(NULLIF(TRIM(service_name), ''), 'Unspecified Service') AS service_name,
           COALESCE(NULLIF(TRIM(resource_id), ''), 'Unspecified Resource') AS resource_id,
           COUNT(*) AS record_count,
           SUM(CASE WHEN ${metricCol} > 0 THEN ${metricCol} ELSE 0 END) AS positive_cost
         FROM int_cloud_billing
         ${dateWhere ? `${dateWhere} AND ${metricCol} > 0` : `WHERE ${metricCol} > 0`}
         GROUP BY 1, 2, 3, 4, 5`,
        params
      ),
    ]);

    const totals = totalsRows[0] || {};
    const currencies = currencyRows.map((r) => r.billing_currency).filter(Boolean);
    const positiveTotal = toNumber(totals.positive_total_cost) ?? 0;

    // Determine top buckets per dimension so the Sankey stays readable AND strictly reconciles to 100%.
    const sumBy = (rows, keyFn) => {
      const map = new Map();
      for (const r of rows) {
        const k = keyFn(r);
        map.set(k, (map.get(k) || 0) + (toNumber(r.positive_cost) ?? 0));
      }
      return [...map.entries()].sort((a, b) => b[1] - a[1]);
    };

    const topAccountKeys = new Set(
      sumBy(flowRows, (r) => `${r.source_provider}|||${r.sub_account_id}`)
        .slice(0, topAccounts)
        .map(([k]) => k)
    );
    const topCategoryKeys = new Set(
      sumBy(flowRows, (r) => r.service_category)
        .slice(0, topCategories)
        .map(([k]) => k)
    );
    const topServiceKeys = new Set(
      sumBy(flowRows, (r) => r.service_name)
        .slice(0, topServices)
        .map(([k]) => k)
    );
    const topResourceKeys = new Set(
      sumBy(flowRows, (r) => r.resource_id)
        .slice(0, topResources)
        .map(([k]) => k)
    );

    const nodesMap = new Map();
    const linksMap = new Map();

    const ensureNode = (id, label, layer, column, provider, fullName) => {
      if (!nodesMap.has(id)) {
        nodesMap.set(id, {
          id,
          label,
          full_name: fullName || label,
          layer,
          column,
          provider: provider || null,
          value: 0,
          record_count: 0,
        });
      }
      return nodesMap.get(id);
    };

    const addLink = (sourceId, targetId, value, records) => {
      if (value <= 0) return;
      const key = `${sourceId}>>>${targetId}`;
      const existing = linksMap.get(key);
      if (existing) {
        existing.value += value;
        existing.record_count += records;
      } else {
        linksMap.set(key, {
          source: sourceId,
          target: targetId,
          value,
          record_count: records,
        });
      }
    };

    let aggregatedFlowTotal = 0;
    const columns =
      view === 'resource'
        ? ['Cloud Provider', 'Service Category', 'Service', 'Top Resource']
        : ['Cloud Provider', 'Cloud Account', 'Service Category', 'Service'];

    for (const row of flowRows) {
      const val = toNumber(row.positive_cost) ?? 0;
      const recs = toNumber(row.record_count) ?? 0;
      if (val <= 0) continue;
      aggregatedFlowTotal += val;

      const providerId = `provider:${row.source_provider}`;
      ensureNode(providerId, row.source_provider, 'provider', 0, row.source_provider, row.source_provider);

      const categoryRaw = row.service_category;
      const categoryLabel = topCategoryKeys.has(categoryRaw) ? categoryRaw : 'Other Categories';
      const categoryId = `category:${categoryLabel}`;

      const serviceRaw = row.service_name;
      const serviceLabel = topServiceKeys.has(serviceRaw) ? serviceRaw : 'Other Services';
      const serviceId = `service:${serviceLabel}`;

      let chain;
      if (view === 'resource') {
        ensureNode(categoryId, categoryLabel, 'category', 1, null, categoryLabel);
        ensureNode(serviceId, serviceLabel, 'service', 2, null, serviceLabel);
        const resRaw = row.resource_id;
        const isTopRes = topResourceKeys.has(resRaw);
        const resLabel = isTopRes ? shortResourceLabel(resRaw) : 'Other Resources';
        const resId = `resource:${isTopRes ? resRaw : '__other__'}`;
        ensureNode(resId, resLabel, 'resource', 3, isTopRes ? row.source_provider : null, isTopRes ? resRaw : 'Other Resources');
        chain = [providerId, categoryId, serviceId, resId];
      } else {
        const acctKey = `${row.source_provider}|||${row.sub_account_id}`;
        const isTopAcct = topAccountKeys.has(acctKey);
        const acctLabel = isTopAcct
          ? shortSubAccountLabel(row.source_provider, row.sub_account_id)
          : 'Other Accounts';
        const acctId = `account:${isTopAcct ? acctKey : '__other__'}`;
        ensureNode(
          acctId,
          acctLabel,
          'account',
          1,
          isTopAcct ? row.source_provider : null,
          isTopAcct ? `${row.source_provider} · ${row.sub_account_id}` : 'Other Accounts'
        );
        ensureNode(categoryId, categoryLabel, 'category', 2, null, categoryLabel);
        ensureNode(serviceId, serviceLabel, 'service', 3, null, serviceLabel);
        chain = [providerId, acctId, categoryId, serviceId];
      }

      for (const nodeId of chain) {
        const node = nodesMap.get(nodeId);
        node.value += val;
        node.record_count += recs;
      }
      for (let i = 0; i < chain.length - 1; i += 1) {
        addLink(chain[i], chain[i + 1], val, recs);
      }
    }

    const nodes = [...nodesMap.values()].map((n) => ({
      ...n,
      percentage: positiveTotal > 0 ? (n.value / positiveTotal) * 100 : 0,
    }));

    const links = [...linksMap.values()]
      .sort((a, b) => b.value - a.value)
      .map((l) => ({
        ...l,
        percentage: positiveTotal > 0 ? (l.value / positiveTotal) * 100 : 0,
      }));

    res.json({
      metadata: {
        metric: metricCol,
        view,
        columns,
        currency: currencies.length === 1 ? currencies[0] : null,
        currencies,
        date_range: {
          min_date: totals.min_date || null,
          max_date: totals.max_date || null,
        },
        note: 'Positive cost line items flow left-to-right from source dimensions in int_cloud_billing. Residual items beyond Top-N are grouped into explicit "Other" buckets so every stage reconciles to 100% of positive spend.',
      },
      summary: {
        net_total_cost: toNumber(totals.net_total_cost) ?? 0,
        positive_flow_total: positiveTotal,
        negative_credits_excluded: toNumber(totals.negative_total_cost) ?? 0,
        total_records: toNumber(totals.total_records) ?? 0,
        positive_records: toNumber(totals.positive_records) ?? 0,
        negative_records: toNumber(totals.negative_records) ?? 0,
        reconciliation_delta: Math.abs(positiveTotal - aggregatedFlowTotal),
        node_count: nodes.length,
        link_count: links.length,
      },
      nodes,
      links,
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/allocation', async (req, res, next) => {
  try {
    const startDate = parseDateParam(req.query.start_date, 'start_date');
    const endDate = parseDateParam(req.query.end_date, 'end_date');
    const params = {};
    const dateWhere = buildDateFilter('charge_date', startDate, endDate, params);

    const [totalsRows, rawCostCenters, normalizedCostCenters, normalizedResourceGroups, currencyRows] =
      await Promise.all([
        queryAll(
          `SELECT
             COALESCE(SUM(effective_cost), 0) AS total_effective_cost,
             COALESCE(SUM(billed_cost), 0) AS total_billed_cost,
             COUNT(*) AS total_records,
             COUNT(DISTINCT resource_id) AS total_resources,
             SUM(CASE WHEN NULLIF(TRIM(cost_center), '') IS NOT NULL THEN effective_cost ELSE 0 END) AS tagged_effective_cost,
             SUM(CASE WHEN NULLIF(TRIM(cost_center), '') IS NOT NULL THEN 1 ELSE 0 END) AS tagged_records
           FROM int_cloud_billing
           ${dateWhere}`,
          params
        ),
        queryAll(
          `SELECT
             COALESCE(NULLIF(TRIM(cost_center), ''), 'Unassigned') AS cost_center,
             source_provider,
             billing_currency,
             COUNT(*) AS record_count,
             COUNT(DISTINCT resource_id) AS resource_count,
             SUM(effective_cost) AS total_effective_cost,
             SUM(billed_cost) AS total_billed_cost
           FROM int_cloud_billing
           ${dateWhere}
           GROUP BY 1, 2, 3
           ORDER BY 6 DESC`,
          params
        ),
        queryAll(
          `SELECT
             COALESCE(NULLIF(LOWER(TRIM(cost_center)), ''), 'unassigned') AS normalized_key,
             ARRAY_AGG(DISTINCT COALESCE(NULLIF(TRIM(cost_center), ''), 'Unassigned')) AS source_variants,
             ARRAY_AGG(DISTINCT source_provider) AS providers,
             COUNT(*) AS record_count,
             COUNT(DISTINCT resource_id) AS resource_count,
             SUM(effective_cost) AS total_effective_cost,
             SUM(billed_cost) AS total_billed_cost
           FROM int_cloud_billing
           ${dateWhere}
           GROUP BY 1
           ORDER BY 6 DESC`,
          params
        ),
        queryAll(
          `SELECT
             COALESCE(NULLIF(LOWER(TRIM(resource_group_name)), ''), 'unassigned') AS normalized_key,
             ARRAY_AGG(DISTINCT COALESCE(NULLIF(TRIM(resource_group_name), ''), 'Unassigned')) AS source_variants,
             ARRAY_AGG(DISTINCT source_provider) AS providers,
             COUNT(*) AS record_count,
             COUNT(DISTINCT resource_id) AS resource_count,
             SUM(effective_cost) AS total_effective_cost,
             SUM(billed_cost) AS total_billed_cost
           FROM int_cloud_billing
           ${dateWhere}
           GROUP BY 1
           ORDER BY 6 DESC
           LIMIT 15`,
          params
        ),
        queryAll(
          `SELECT DISTINCT billing_currency
           FROM int_cloud_billing
           ${dateWhere}`,
          params
        ),
      ]);

    const totals = totalsRows[0] || {};
    const totalEffective = toNumber(totals.total_effective_cost) ?? 0;
    const taggedEffective = toNumber(totals.tagged_effective_cost) ?? 0;
    const currencies = currencyRows.map((r) => r.billing_currency).filter(Boolean);

    const normalizeVariants = (val) => {
      if (Array.isArray(val)) return val.map(String).sort();
      return val ? [String(val)] : [];
    };

    const normalizedCcList = normalizedCostCenters.map((row) => {
      const variants = normalizeVariants(row.source_variants);
      const eff = toNumber(row.total_effective_cost) ?? 0;
      const displayLabel = variants.length > 0 ? variants[0] : row.normalized_key;
      return {
        normalized_key: row.normalized_key,
        label: displayLabel,
        source_variants: variants,
        has_case_fragmentation: variants.length > 1,
        providers: normalizeVariants(row.providers),
        record_count: toNumber(row.record_count) ?? 0,
        resource_count: toNumber(row.resource_count) ?? 0,
        total_effective_cost: eff,
        total_billed_cost: toNumber(row.total_billed_cost) ?? 0,
        share_pct: totalEffective > 0 ? (eff / totalEffective) * 100 : 0,
        methodology: variants.length > 1 ? 'case_normalized_tag' : 'source_tag_raw',
      };
    });

    const normalizedRgList = normalizedResourceGroups.map((row) => {
      const variants = normalizeVariants(row.source_variants);
      const eff = toNumber(row.total_effective_cost) ?? 0;
      const displayLabel = variants.length > 0 ? variants[0] : row.normalized_key;
      return {
        normalized_key: row.normalized_key,
        label: displayLabel,
        source_variants: variants,
        has_case_fragmentation: variants.length > 1,
        providers: normalizeVariants(row.providers),
        record_count: toNumber(row.record_count) ?? 0,
        resource_count: toNumber(row.resource_count) ?? 0,
        total_effective_cost: eff,
        total_billed_cost: toNumber(row.total_billed_cost) ?? 0,
        share_pct: totalEffective > 0 ? (eff / totalEffective) * 100 : 0,
        methodology: variants.length > 1 ? 'case_normalized_tag' : 'source_tag_raw',
      };
    });

    res.json({
      metadata: {
        currency: currencies.length === 1 ? currencies[0] : null,
        business_unit_status: 'pending_upstream_model',
        business_unit_note:
          'Formal Business-Unit allocation model from member-4-BhanuPrakash is not yet merged into main. Below are verified source billing Cost Centers and Resource Groups (with transparent raw vs case-normalized comparison).',
      },
      summary: {
        total_effective_cost: totalEffective,
        total_billed_cost: toNumber(totals.total_billed_cost) ?? 0,
        tagged_effective_cost: taggedEffective,
        tag_coverage_pct: totalEffective > 0 ? (taggedEffective / totalEffective) * 100 : 0,
        total_records: toNumber(totals.total_records) ?? 0,
        tagged_records: toNumber(totals.tagged_records) ?? 0,
        total_resources: toNumber(totals.total_resources) ?? 0,
        raw_cost_center_count: rawCostCenters.length,
        normalized_cost_center_count: normalizedCcList.length,
        fragmented_cost_center_groups: normalizedCcList.filter((r) => r.has_case_fragmentation).length,
      },
      business_units: [],
      raw_cost_centers: rawCostCenters.map((row) => {
        const eff = toNumber(row.total_effective_cost) ?? 0;
        return {
          cost_center: row.cost_center,
          source_provider: row.source_provider,
          billing_currency: row.billing_currency,
          record_count: toNumber(row.record_count) ?? 0,
          resource_count: toNumber(row.resource_count) ?? 0,
          total_effective_cost: eff,
          total_billed_cost: toNumber(row.total_billed_cost) ?? 0,
          share_pct: totalEffective > 0 ? (eff / totalEffective) * 100 : 0,
          methodology: 'source_tag_raw',
        };
      }),
      normalized_cost_centers: normalizedCcList,
      resource_groups: normalizedRgList,
    });
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard/anomalies', async (_req, res, next) => {
  try {
    const [cloudDays, cpauDays] = await Promise.all([
      queryAll(
        `WITH stats AS (
           SELECT
             AVG(total_effective_cost) AS mean_cost,
             STDDEV_POP(total_effective_cost) AS std_cost
           FROM fct_daily_cloud_cost
           WHERE total_effective_cost > 1
         )
         SELECT
           d.charge_date::VARCHAR AS date,
           d.billing_currency,
           d.total_effective_cost AS actual_value,
           d.billing_record_count,
           s.mean_cost AS baseline_mean,
           s.std_cost AS baseline_stddev,
           (d.total_effective_cost - s.mean_cost) / NULLIF(s.std_cost, 0) AS z_score,
           ((d.total_effective_cost - s.mean_cost) / NULLIF(s.mean_cost, 0)) * 100 AS pct_deviation
         FROM fct_daily_cloud_cost d
         CROSS JOIN stats s
         WHERE d.total_effective_cost > 1
         ORDER BY d.charge_date ASC`
      ),
      queryAll(
        `WITH stats AS (
           SELECT
             AVG(cost_per_active_user) AS mean_cpau,
             STDDEV_POP(cost_per_active_user) AS std_cpau
           FROM fct_cost_per_user
         )
         SELECT
           c.usage_date::VARCHAR AS date,
           c.cost_per_active_user AS actual_value,
           c.total_cost,
           c.daily_active_users,
           s.mean_cpau AS baseline_mean,
           s.std_cpau AS baseline_stddev,
           (c.cost_per_active_user - s.mean_cpau) / NULLIF(s.std_cpau, 0) AS z_score,
           ((c.cost_per_active_user - s.mean_cpau) / NULLIF(s.mean_cpau, 0)) * 100 AS pct_deviation
         FROM fct_cost_per_user c
         CROSS JOIN stats s
         ORDER BY c.usage_date ASC`
      ),
    ]);

    const cloudCostAnomalies = cloudDays.map((row) => {
      const z = toNumber(row.z_score);
      const isOutlier = Math.abs(z ?? 0) >= 1.5;
      return {
        date: row.date,
        billing_currency: row.billing_currency,
        actual_value: toNumber(row.actual_value),
        billing_record_count: toNumber(row.billing_record_count) ?? 0,
        baseline_mean: toNumber(row.baseline_mean),
        baseline_stddev: toNumber(row.baseline_stddev),
        z_score: z,
        pct_deviation: toNumber(row.pct_deviation),
        is_outlier: isOutlier,
        severity: classifyAnomalySeverity(z),
        direction: classifyAnomalyDirection(z),
        detection_method: 'z_score_pop_1.5',
        provider: 'Azure',
        resource: 'All Azure Daily Charges',
        notification_status: null,
      };
    });

    const cpauAnomalies = cpauDays.map((row) => {
      const z = toNumber(row.z_score);
      const isOutlier = Math.abs(z ?? 0) >= 1.5;
      return {
        date: row.date,
        actual_value: toNumber(row.actual_value),
        total_cost: toNumber(row.total_cost),
        daily_active_users: toNumber(row.daily_active_users) ?? 0,
        baseline_mean: toNumber(row.baseline_mean),
        baseline_stddev: toNumber(row.baseline_stddev),
        z_score: z,
        pct_deviation: toNumber(row.pct_deviation),
        is_outlier: isOutlier,
        severity: classifyAnomalySeverity(z),
        direction: classifyAnomalyDirection(z),
        detection_method: 'z_score_pop_1.5',
        provider: 'Shared Pool',
        resource: 'Shared Cloud Billing / DAU',
        notification_status: null,
      };
    });

    const allOutliers = [
      ...cloudCostAnomalies.filter((r) => r.is_outlier),
      ...cpauAnomalies.filter((r) => r.is_outlier),
    ];

    res.json({
      summary: {
        total_anomalies: allOutliers.length,
        cloud_cost_anomalies_count: cloudCostAnomalies.filter((r) => r.is_outlier).length,
        cpau_anomalies_count: cpauAnomalies.filter((r) => r.is_outlier).length,
        critical_count: allOutliers.filter((r) => r.severity === 'critical').length,
        high_count: allOutliers.filter((r) => r.severity === 'high').length,
        medium_count: allOutliers.filter((r) => r.severity === 'medium').length,
        detection_method: 'Population Z-Score (|z| ≥ 1.5)',
        threshold_z_score: 1.5,
        webhook_status: 'pending_upstream_integration',
      },
      cloud_cost_anomalies: cloudCostAnomalies,
      cpau_anomalies: cpauAnomalies,
    });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  const status = err.status || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
  });
});

export default app;

if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`FinOpsFlow read-only API listening on http://localhost:${PORT}`);
    console.log(`Connected in READ_ONLY mode to: ${DB_PATH}`);
  });
}
