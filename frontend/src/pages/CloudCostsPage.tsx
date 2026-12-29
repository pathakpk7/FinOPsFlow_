import { useState } from 'react';
import { CalendarDays, Database, DollarSign, Layers } from 'lucide-react';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
import { ProviderSharePie } from '../components/charts/ProviderSharePie';
import { TrendChart } from '../components/charts/TrendChart';
import { KpiCard } from '../components/shared/KpiCard';
import { SectionCard } from '../components/shared/SectionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/shared/StateNotice';
import { finopsApi } from '../api/finopsApi';
import { useApiQuery } from '../hooks/useApiQuery';
import type { DateRangeFilter } from '../types/finops';
import {
  formatAccountShortLabel,
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatShortDate,
} from '../utils/formatters';

interface CloudCostsPageProps {
  dateRange: DateRangeFilter;
  refreshTrigger: number;
  onResetDateRange: () => void;
}

export function CloudCostsPage({
  dateRange,
  refreshTrigger,
  onResetDateRange,
}: CloudCostsPageProps) {
  const [awsMetric, setAwsMetric] = useState<'total_list_cost' | 'total_effective_cost'>(
    'total_list_cost'
  );

  const dailyCost = useApiQuery(
    (signal) => finopsApi.getDailyCost(dateRange, signal),
    [dateRange.startDate, dateRange.endDate],
    refreshTrigger
  );
  const providers = useApiQuery(
    (signal) => finopsApi.getProviders(signal),
    [],
    refreshTrigger
  );
  const services = useApiQuery(
    (signal) => finopsApi.getServices(undefined, signal),
    [],
    refreshTrigger
  );
  const accounts = useApiQuery(
    (signal) => finopsApi.getAccounts(undefined, signal),
    [],
    refreshTrigger
  );

  const error = dailyCost.error || providers.error || services.error || accounts.error;
  const dailyRows = dailyCost.data?.daily ?? [];
  const azureDaily = dailyCost.data?.by_provider?.Azure ?? [];
  const awsDaily = dailyCost.data?.by_provider?.AWS ?? [];
  const monthlyRows = dailyCost.data?.monthly ?? [];
  const currency =
    dailyRows[0]?.billing_currency ??
    providers.data?.records[0]?.billing_currency ??
    null;

  const hasRows = dailyRows.length > 0;
  const totalEffective = hasRows
    ? dailyRows.reduce((sum, r) => sum + (r.total_effective_cost ?? 0), 0)
    : null;
  const totalBilled = hasRows
    ? dailyRows.reduce((sum, r) => sum + (r.total_billed_cost ?? 0), 0)
    : null;
  const totalRecords = hasRows
    ? dailyRows.reduce((sum, r) => sum + r.billing_record_count, 0)
    : null;

  const topServices = Object.values(
    (services.data?.records ?? []).reduce<
      Record<string, { service_name: string; total_effective_cost: number }>
    >((acc, s) => {
      const cost = s.total_effective_cost ?? 0;
      if (cost <= 0) return acc;
      const existing = acc[s.service_name];
      if (existing) {
        existing.total_effective_cost += cost;
      } else {
        acc[s.service_name] = {
          service_name: s.service_name,
          total_effective_cost: cost,
        };
      }
      return acc;
    }, {})
  )
    .sort((a, b) => b.total_effective_cost - a.total_effective_cost)
    .slice(0, 8);

  const topAccounts = (accounts.data?.records ?? [])
    .filter((a) => (a.total_effective_cost ?? 0) > 0)
    .slice(0, 8)
    .map((a) => ({
      ...a,
      account_label: formatAccountShortLabel(a.source_provider, a.sub_account_id),
      full_account_label: `${a.source_provider} · Account ${a.billing_account_id} · ${a.sub_account_id}`,
    }));

  const providerPie = (providers.data?.records ?? []).map((p) => ({
    name: `${p.source_provider} (${p.provider_name})`,
    value: Math.max(0, p.total_effective_cost ?? 0),
    exactValue: p.total_effective_cost ?? 0,
    records: p.billing_record_count,
  }));

  return (
    <div className="space-y-6">
      {error && (
        <ErrorState
          message={error}
          onRetry={() => {
            dailyCost.refetch();
            providers.refetch();
            services.refetch();
            accounts.refetch();
          }}
        />
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Effective Cost (Range)"
          value={
            dailyCost.loading
              ? '—'
              : totalEffective !== null
                ? formatCurrency(totalEffective, currency)
                : 'No data in range'
          }
          subtitle="Amortized & effective cloud spend"
          badge={currency ?? 'Unspecified'}
          icon={DollarSign}
          accent="sky"
          loading={dailyCost.loading}
        />
        <KpiCard
          title="Billed Cost (Range)"
          value={
            dailyCost.loading
              ? '—'
              : totalBilled !== null
                ? formatCurrency(totalBilled, currency)
                : 'No data in range'
          }
          subtitle="Invoiced gross cloud expenditure"
          badge={currency ?? 'Unspecified'}
          icon={Layers}
          accent="emerald"
          loading={dailyCost.loading}
        />
        <KpiCard
          title="Billing Days"
          value={
            dailyCost.loading
              ? '—'
              : hasRows
                ? formatInteger(dailyRows.length)
                : 'No data in range'
          }
          subtitle={
            dailyCost.data?.date_bounds.min_date
              ? `Azure: 19 days (Jun 2024) · AWS: 6 days (Dec 2026)`
              : undefined
          }
          icon={CalendarDays}
          accent="amber"
          loading={dailyCost.loading}
        />
        <KpiCard
          title="Billing Line Items"
          value={
            dailyCost.loading
              ? '—'
              : totalRecords !== null
                ? formatInteger(totalRecords)
                : 'No data in range'
          }
          subtitle="Across AWS & Azure FOCUS records"
          icon={Database}
          accent="indigo"
          loading={dailyCost.loading}
        />
      </div>

      {/* Separate Daily Cloud Cost Trends: Azure & AWS */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard
          title="Azure Daily Cloud Cost Trend"
          subtitle="Enterprise Agreement daily spend · June 1–19, 2024 (Effective = Billed)"
        >
          {dailyCost.loading ? (
            <LoadingState />
          ) : azureDaily.length === 0 ? (
            <EmptyState
              title="No Azure billing records in selected range"
              description="Azure EA billing data covers June 1–19, 2024."
              actionLabel={
                dateRange.startDate || dateRange.endDate
                  ? 'Show All Cloud Cost Dates'
                  : undefined
              }
              onAction={onResetDateRange}
            />
          ) : (
            <TrendChart
              data={azureDaily}
              xKey="charge_date"
              series={[
                {
                  key: 'total_effective_cost',
                  label: 'Azure Effective / Billed Cost',
                  color: CHART_COLORS.sky,
                },
              ]}
              xFormatter={formatShortDate}
              yFormatter={(val) => formatCompactCurrency(val, currency)}
              tooltipFormatter={(val, name) => [formatCurrency(val, currency), name]}
            />
          )}
        </SectionCard>

        <SectionCard
          title="AWS Daily Cloud Cost Trend"
          subtitle="CUR 2.0 daily activity · December 9–14, 2026 (Gross List vs Net Effective)"
          action={
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setAwsMetric('total_list_cost')}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  awsMetric === 'total_list_cost'
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Gross List
              </button>
              <button
                type="button"
                onClick={() => setAwsMetric('total_effective_cost')}
                className={`rounded-md px-2.5 py-1 font-medium transition ${
                  awsMetric === 'total_effective_cost'
                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                Net Effective
              </button>
            </div>
          }
        >
          {dailyCost.loading ? (
            <LoadingState />
          ) : awsDaily.length === 0 ? (
            <EmptyState
              title="No AWS billing records in selected range"
              description="AWS CUR billing data covers December 9–14, 2026."
              actionLabel={
                dateRange.startDate || dateRange.endDate
                  ? 'Show All Cloud Cost Dates'
                  : undefined
              }
              onAction={onResetDateRange}
            />
          ) : (
            <TrendChart
              data={awsDaily}
              xKey="charge_date"
              variant="line"
              series={[
                {
                  key: awsMetric,
                  label:
                    awsMetric === 'total_list_cost'
                      ? 'AWS Gross List Cost'
                      : 'AWS Net Effective Cost',
                  color: CHART_COLORS.amber,
                },
              ]}
              xFormatter={formatShortDate}
              yFormatter={(val) => formatCompactCurrency(val, currency)}
              tooltipFormatter={(val, name) => [formatCurrency(val, currency), name]}
            />
          )}
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <SectionCard
          title="Provider Expenditure Share"
          subtitle="Normalized spend split across AWS and Azure"
        >
          {providers.loading ? (
            <LoadingState />
          ) : providerPie.length === 0 ? (
            <EmptyState />
          ) : (
            <ProviderSharePie
              data={providerPie}
              currency={currency}
              height={190}
              valueFormatter={(val) => formatCurrency(val, currency)}
            />
          )}
        </SectionCard>

        <SectionCard
          title="Monthly Cloud Cost Rollup"
          subtitle="Calendar month aggregation across billing periods"
        >
          {dailyCost.loading ? (
            <LoadingState />
          ) : monthlyRows.length === 0 ? (
            <EmptyState />
          ) : (
            <CategoryBarChart
              data={monthlyRows}
              nameKey="month"
              valueKey="total_effective_cost"
              valueLabel="Monthly Effective Cost"
              height={300}
              barColor={CHART_COLORS.indigo}
              axisFormatter={(val) => formatCompactCurrency(val, currency)}
              valueFormatter={(val) => formatCurrency(val, currency)}
            />
          )}
        </SectionCard>

        <SectionCard
          title="Daily Billing Record Volume"
          subtitle="Number of FOCUS billing line items processed per day"
        >
          {dailyCost.loading ? (
            <LoadingState />
          ) : dailyRows.length === 0 ? (
            <EmptyState />
          ) : (
            <TrendChart
              data={dailyRows}
              xKey="charge_date"
              series={[
                {
                  key: 'billing_record_count',
                  label: 'Billing Line Items',
                  color: CHART_COLORS.indigo,
                },
              ]}
              height={300}
              xFormatter={formatShortDate}
              yFormatter={(val) => formatInteger(val)}
              tooltipFormatter={(val, name) => [formatInteger(val), name]}
            />
          )}
        </SectionCard>
      </div>

      <SectionCard
        title="Top Services by Effective Cost"
        subtitle="Leading cloud services ranked by effective expenditure"
      >
        {services.loading ? (
          <LoadingState />
        ) : topServices.length === 0 ? (
          <EmptyState />
        ) : (
          <CategoryBarChart
            data={topServices}
            nameKey="service_name"
            valueKey="total_effective_cost"
            valueLabel="Effective Cost"
            layout="vertical"
            height={320}
            barColor={CHART_COLORS.sky}
            axisFormatter={(val) => formatCompactCurrency(val, currency)}
            valueFormatter={(val) => formatCurrency(val, currency)}
          />
        )}
      </SectionCard>

      <SectionCard
        title="Account-Level Expenditure"
        subtitle="Top billing subscriptions ranked by effective spend"
      >
        {accounts.loading ? (
          <LoadingState />
        ) : topAccounts.length === 0 ? (
          <EmptyState />
        ) : (
          <CategoryBarChart
            data={topAccounts}
            nameKey="account_label"
            tooltipNameKey="full_account_label"
            valueKey="total_effective_cost"
            valueLabel="Effective Cost"
            layout="vertical"
            height={320}
            barColor={CHART_COLORS.indigo}
            axisFormatter={(val) => formatCompactCurrency(val, currency)}
            valueFormatter={(val) => formatCurrency(val, currency)}
          />
        )}
      </SectionCard>
    </div>
  );
}
