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

  const azureDaily = dailyCost.data?.by_provider?.Azure ?? [];
  const azurePeakDay = azureDaily.reduce(
    (max, r) => ((r.total_effective_cost ?? 0) > (max?.total_effective_cost ?? 0) ? r : max),
    azureDaily[0]
  );

  const cpauRecords = cpau.data?.records ?? [];
  const lowestCpauDay = cpauRecords.reduce(
    (min, r) =>
      (r.cost_per_active_user ?? Infinity) < (min?.cost_per_active_user ?? Infinity)
        ? r
        : min,
    cpauRecords[0]
  );

  const topServiceShare =
    topServices.length > 0 && (ov?.cloud_cost.total_effective_cost ?? 0) > 0
      ? (
          (topServices[0].total_effective_cost /
            (ov?.cloud_cost.total_effective_cost ?? 1)) *
          100
        ).toFixed(1)
      : null;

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
        title="How to Read This Dashboard"
        description="Tip: Click the '?' / 'Explain' button on any card or chart to flip it for a plain-English summary. Cloud bills cover Azure (Jun 2024) and AWS (Dec 2026) in USD; Cost Per User covers a separate 22-day shared-cost study (Dec 10–31, 2025)."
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
            plainSummary:
              'Total final cloud bill across Microsoft Azure and Amazon AWS after discounts and free-tier credits.',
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
              ? `${formatInteger(ov.dau.total_active_user_days)} total visits`
              : undefined,
            plainSummary:
              'Average number of individual people using the application each day over the full year tracked.',
            icon: Users,
            accent: 'emerald',
            loading: overview.loading,
          },
          {
            title: 'Cost Per Active User',
            value: ov ? formatCpau(ov.unit_economics.weighted_cpau) : '—',
            subtitle: ov
              ? `Typical day: ${formatCpau(ov.unit_economics.average_daily_cpau)}`
              : undefined,
            badge: 'Cost units / user',
            plainSummary:
              'Shared cloud cost divided by active users during the 22-day overlap. Lower means each user costs less to serve. Currency unit is unspecified.',
            icon: Scale,
            accent: 'amber',
            loading: overview.loading,
          },
          {
            title: 'Billing Line Items',
            value: ov ? formatInteger(ov.cloud_cost.total_billing_records) : '—',
            subtitle: ov
              ? `+ ${formatInteger(ov.unit_economics.billing_record_count)} shared-cost rows`
              : undefined,
            badge: ov
              ? `${formatInteger(ov.cloud_cost.active_days)} billing days`
              : undefined,
            plainSummary:
              'Total individual usage charges processed from cloud provider bills (every VM, storage, and API charge is one line item).',
            icon: Database,
            accent: 'indigo',
            loading: overview.loading,
          },
          {
            title: 'Cloud Providers',
            value: ov ? formatInteger(ov.cloud_cost.provider_count) : '—',
            subtitle: 'Amazon AWS & Microsoft Azure',
            badge: 'Unified',
            plainSummary:
              'Number of cloud vendors combined into this dashboard—both AWS and Azure are standardized side by side.',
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
              ? 'How much Microsoft Azure cost each day (Jun 1–19, 2024)'
              : trendScope === 'AWS'
                ? 'Daily AWS pre-credit usage value (Dec 9–14, 2026)'
                : 'Combined daily spending across Azure and AWS'
          }
          insightBadge={
            trendScope === 'Azure' && azurePeakDay
              ? `Highest day: ${formatShortDate(azurePeakDay.charge_date)} (${formatCurrency(azurePeakDay.total_effective_cost, currency)}) · Most days stayed steady near $1,905/day.`
              : trendScope === 'AWS'
                ? 'AWS daily usage stayed under a penny per day and was 100% covered by free-tier credits.'
                : undefined
          }
          plainGuide={{
            summary:
              'Tracks how much money was spent on cloud computing each day. A flat line means predictable daily costs; sharp jumps point to extra usage or new services.',
            howToRead:
              'Move left to right across dates. Use the Azure / AWS / Combined buttons at the top right to view each provider separately without a gap between 2024 and 2026.',
            takeaway:
              'Azure spending remained steady around $1,905/day until June 19. AWS remained near $0 thanks to free-tier credits.',
          }}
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
                ? 'AWS Pre-Credit List Cost'
                : trendScope === 'Azure'
                  ? 'Azure Daily Spend'
                  : 'Combined Daily Spend';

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
          title="Active Users vs Shared Cloud Cost"
          subtitle="Blue bars = total shared daily cost · Green line = number of daily active users"
          insightBadge={
            lowestCpauDay
              ? `Most cost-efficient day: ${formatShortDate(lowestCpauDay.usage_date)} (${formatCpau(lowestCpauDay.cost_per_active_user)} per user with ${formatInteger(lowestCpauDay.daily_active_users)} active users).`
              : undefined
          }
          plainGuide={{
            summary:
              'Compares daily infrastructure spending (blue bars) with how many people actually used the app that day (green line).',
            howToRead:
              'When the green line (users) is high while the blue bar (cost) stays low, the platform is running efficiently—each user costs less.',
            takeaway:
              'From Dec 18 onward, shared cloud costs dropped while daily active users stayed high (~240–260/day), cutting per-user cost nearly in half.',
          }}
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
            title="Where the Money Goes: Azure vs AWS"
            subtitle="Share of total cloud bill between Microsoft Azure and Amazon AWS"
            plainGuide={{
              summary:
                'Shows how much of your total cloud bill comes from Microsoft Azure compared to Amazon AWS.',
              howToRead:
                'The ring shows the percentage split; the cards underneath list the exact dollar bill and how many billing entries each provider had.',
              takeaway:
                'Almost 100% of billed spend is on Azure because AWS usage fell within free-tier credits.',
            }}
            action={
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('cost-flow')}
                  className="text-xs font-medium text-emerald-500 hover:text-emerald-400"
                >
                  Cost Flow →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('providers')}
                  className="text-xs font-medium text-sky-500 hover:text-sky-400"
                >
                  Details →
                </button>
              </div>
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
            title="Top Cloud Services by Spend"
            subtitle="Which individual cloud products cost the most money (hover bars for exact figures)"
            insightBadge={
              topServices.length > 0 && topServiceShare
                ? `#1 cost driver: ${topServices[0].service_name} (${formatCurrency(topServices[0].total_effective_cost, currency)}, ${topServiceShare}% of total cloud spend).`
                : undefined
            }
            plainGuide={{
              summary:
                'Ranks the most expensive cloud tools and services from highest to lowest.',
              howToRead:
                'Longer blue bars mean higher total spending on that service. Hover any bar to see the exact dollar amount.',
              takeaway:
                'A single service (Microsoft.Fabric) accounts for over half of the entire cloud bill, making it the #1 place to look for savings.',
            }}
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
                valueLabel="Total Spend"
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
