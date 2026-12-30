import { useState } from 'react';
import { Cloud, Database, DollarSign, Scale, Users } from 'lucide-react';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
import { ProviderSharePie } from '../components/charts/ProviderSharePie';
import { TrendChart } from '../components/charts/TrendChart';
import { UnitEconomicsComparisonChart } from '../components/charts/UnitEconomicsComparisonChart';
import { KpiBentoRow } from '../components/shared/KpiCard';
import { SectionCard } from '../components/shared/SectionCard';
import {
  EmptyState,
  ErrorState,
  InfoBanner,
  LoadingState,
} from '../components/shared/StateNotice';
import { finopsApi } from '../api/finopsApi';
import { useApiQuery } from '../hooks/useApiQuery';
import type { DateRangeFilter, NavSection } from '../types/finops';
import {
  formatCompactCurrency,
  formatCpau,
  formatCurrency,
  formatDecimal,
  formatInteger,
  formatShortDate,
} from '../utils/formatters';

interface OverviewPageProps {
  dateRange: DateRangeFilter;
  refreshTrigger: number;
  onNavigate: (section: NavSection) => void;
}

export function OverviewPage({
  dateRange,
  refreshTrigger,
  onNavigate,
}: OverviewPageProps) {
  const [trendScope, setTrendScope] = useState<'Azure' | 'AWS' | 'Combined'>('Azure');

  const overview = useApiQuery(
    (signal) => finopsApi.getOverview(dateRange, signal),
    [dateRange.startDate, dateRange.endDate],
    refreshTrigger
  );
  const dailyCost = useApiQuery(
    (signal) => finopsApi.getDailyCost(dateRange, signal),
    [dateRange.startDate, dateRange.endDate],
    refreshTrigger
  );
  const cpau = useApiQuery(
    (signal) => finopsApi.getCpau(dateRange, signal),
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

  const primaryError = overview.error || dailyCost.error || cpau.error;
  const ov = overview.data;
  const currency = ov?.cloud_cost.billing_currency ?? null;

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

  const providerPieData = (providers.data?.records ?? []).map((p) => ({
    name: `${p.source_provider} (${p.provider_name})`,
    value: Math.max(0, p.total_effective_cost ?? 0),
    exactValue: p.total_effective_cost ?? 0,
    records: p.billing_record_count,
  }));

  return (
    <div className="space-y-6">
      {primaryError && (
        <ErrorState
          message={primaryError}
          onRetry={() => {
            overview.refetch();
            dailyCost.refetch();
            cpau.refetch();
          }}
        />
      )}

      <InfoBanner
        title="Analytical Scope"
        description="Unified FOCUS 1.0 cloud billing covers AWS & Azure expenditure (Jun 2024 & Dec 2026) in USD; Unit Economics covers the validated 22-day overlap (Dec 10–31, 2025) where the synthetic cost unit is unspecified."
      />

      <KpiBentoRow
        columns={5}
        cards={[
          {
            title: 'Total Cloud Cost',
            value: ov
              ? formatCurrency(ov.cloud_cost.total_effective_cost, currency)
              : '—',
            subtitle: ov?.cloud_cost.date_range.min_date
              ? `${ov.cloud_cost.date_range.min_date} to ${ov.cloud_cost.date_range.max_date}`
              : 'No billing records in range',
            badge: currency ?? 'Multi/None',
            icon: DollarSign,
            accent: 'sky',
            loading: overview.loading,
          },
          {
            title: 'Daily Active Users',
            value: ov ? formatDecimal(ov.dau.average_dau, 2) : '—',
            subtitle: ov
              ? `Avg across ${formatInteger(ov.dau.total_days)} days · Peak ${formatInteger(ov.dau.max_dau)}`
              : undefined,
            badge: ov
              ? `${formatInteger(ov.dau.total_active_user_days)} user-days`
              : undefined,
            icon: Users,
            accent: 'emerald',
            loading: overview.loading,
          },
          {
            title: 'Cost Per Active User',
            value: ov ? formatCpau(ov.unit_economics.weighted_cpau) : '—',
            subtitle: ov
              ? `Avg daily: ${formatCpau(ov.unit_economics.average_daily_cpau)}`
              : undefined,
            badge: 'Unspecified unit',
            icon: Scale,
            accent: 'amber',
            loading: overview.loading,
          },
          {
            title: 'Total Billing Records',
            value: ov ? formatInteger(ov.cloud_cost.total_billing_records) : '—',
            subtitle: ov
              ? `+ ${formatInteger(ov.unit_economics.billing_record_count)} unit-econ rows`
              : undefined,
            badge: ov
              ? `${formatInteger(ov.cloud_cost.active_days)} billing days`
              : undefined,
            icon: Database,
            accent: 'indigo',
            loading: overview.loading,
          },
          {
            title: 'Cloud Providers',
            value: ov ? formatInteger(ov.cloud_cost.provider_count) : '—',
            subtitle: 'AWS CUR 2.0 & Azure FOCUS',
            badge: 'FOCUS 1.0',
            icon: Cloud,
            accent: 'slate',
            loading: overview.loading,
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard
          title="Daily Cloud Spend Trend"
          subtitle={
            trendScope === 'Azure'
              ? 'Azure daily effective expenditure (Jun 1–19, 2024)'
              : trendScope === 'AWS'
                ? 'AWS daily gross list cost (Dec 9–14, 2026)'
                : 'Combined Azure & AWS effective cost'
          }
          action={
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 text-[11px]">
                {(['Azure', 'AWS', 'Combined'] as const).map((scope) => (
                  <button
                    key={scope}
                    type="button"
                    onClick={() => setTrendScope(scope)}
                    className={`rounded-md px-2 py-1 font-medium transition ${
                      trendScope === scope
                        ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {scope}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('cloud-costs')}
                className="hidden text-xs font-medium text-sky-500 hover:text-sky-400 sm:inline"
              >
                Details →
              </button>
            </div>
          }
        >
          {dailyCost.loading ? (
            <LoadingState label="Loading daily cost trend..." />
          ) : (() => {
            const rows: Array<{
              charge_date: string;
              total_effective_cost: number | null;
              total_list_cost: number | null;
            }> =
              trendScope === 'Azure'
                ? dailyCost.data?.by_provider?.Azure ?? []
                : trendScope === 'AWS'
                  ? dailyCost.data?.by_provider?.AWS ?? []
                  : dailyCost.data?.daily ?? [];
            const valueKey =
              trendScope === 'AWS' ? 'total_list_cost' : 'total_effective_cost';
            const seriesColor =
              trendScope === 'AWS' ? CHART_COLORS.amber : CHART_COLORS.sky;
            const seriesLabel =
              trendScope === 'AWS'
                ? 'AWS Gross List Cost'
                : trendScope === 'Azure'
                  ? 'Azure Effective Cost'
                  : 'Combined Effective Cost';

            return rows.length === 0 ? (
              <EmptyState />
            ) : (
              <TrendChart
                data={rows}
                xKey="charge_date"
                variant={trendScope === 'AWS' ? 'line' : 'area'}
                series={[
                  {
                    key: valueKey,
                    label: seriesLabel,
                    color: seriesColor,
                  },
                ]}
                xFormatter={formatShortDate}
                yFormatter={(val) => formatCompactCurrency(val, currency)}
                tooltipFormatter={(val, name) => [formatCurrency(val, currency), name]}
              />
            );
          })()}
        </SectionCard>

        <SectionCard
          title="Unit Economics: DAU vs Shared Cost"
          subtitle="Daily active users compared with shared billing cost (unspecified unit)"
          action={
            <button
              type="button"
              onClick={() => onNavigate('unit-economics')}
              className="text-xs font-medium text-sky-500 hover:text-sky-400"
            >
              Inspect Unit Economics →
            </button>
          }
        >
          {cpau.loading ? (
            <LoadingState label="Loading unit economics..." />
          ) : (cpau.data?.records.length ?? 0) === 0 ? (
            <EmptyState />
          ) : (
            <UnitEconomicsComparisonChart data={cpau.data!.records} height={280} />
          )}
        </SectionCard>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <div className="xl:col-span-2">
          <SectionCard
            title="Provider Expenditure Share"
            subtitle="Normalized spend split across cloud providers"
            action={
              <button
                type="button"
                onClick={() => onNavigate('providers')}
                className="text-xs font-medium text-sky-500 hover:text-sky-400"
              >
                Details →
              </button>
            }
          >
            {providers.loading ? (
              <LoadingState label="Loading providers..." />
            ) : providerPieData.length === 0 ? (
              <EmptyState />
            ) : (
              <ProviderSharePie
                data={providerPieData}
                currency={currency}
                height={200}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />
            )}
          </SectionCard>
        </div>

        <div className="xl:col-span-3">
          <SectionCard
            title="Top Services by Effective Cost"
            subtitle="Leading cloud services ranked by effective expenditure"
            action={
              <button
                type="button"
                onClick={() => onNavigate('services')}
                className="text-xs font-medium text-sky-500 hover:text-sky-400"
              >
                All Services →
              </button>
            }
          >
            {services.loading ? (
              <LoadingState label="Loading top services..." />
            ) : topServices.length === 0 ? (
              <EmptyState />
            ) : (
              <CategoryBarChart
                data={topServices}
                nameKey="service_name"
                valueKey="total_effective_cost"
                valueLabel="Effective Cost"
                layout="vertical"
                height={330}
                barColor={CHART_COLORS.sky}
                axisFormatter={(val) => formatCompactCurrency(val, currency)}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
