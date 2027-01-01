import { useState } from 'react';
import { CalendarDays, Database, DollarSign, Layers } from 'lucide-react';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
import { ProviderSharePie } from '../components/charts/ProviderSharePie';
import { TrendChart } from '../components/charts/TrendChart';
import { KpiBentoRow } from '../components/shared/KpiCard';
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

  const azurePeak = azureDaily.reduce(
    (max, r) => ((r.total_effective_cost ?? 0) > (max?.total_effective_cost ?? 0) ? r : max),
    azureDaily[0]
  );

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

      <KpiBentoRow
        columns={4}
        cards={[
          {
            title: 'Final Cost (Selected Dates)',
            value: dailyCost.loading
              ? '—'
              : totalEffective !== null
                ? formatCurrency(totalEffective, currency)
                : 'No data in range',
            subtitle: 'Net cloud spend after discounts & credits',
            badge: currency ?? 'Unspecified',
            plainSummary:
              'What you actually pay across all cloud resources in the selected date window after any credits or discounts.',
            icon: DollarSign,
            accent: 'sky',
            loading: dailyCost.loading,
          },
          {
            title: 'Total Billed Amount',
            value: dailyCost.loading
              ? '—'
              : totalBilled !== null
                ? formatCurrency(totalBilled, currency)
                : 'No data in range',
            subtitle: 'Invoice amount from providers',
            badge: currency ?? 'Unspecified',
            plainSummary:
              'Gross invoiced total. In this Azure & AWS dataset, billed amount matches final net cost on every day.',
            icon: Layers,
            accent: 'emerald',
            loading: dailyCost.loading,
          },
          {
            title: 'Active Billing Days',
            value: dailyCost.loading
              ? '—'
              : hasRows
                ? formatInteger(dailyRows.length)
                : 'No data in range',
            subtitle: dailyCost.data?.date_bounds.min_date
              ? 'Azure: 19 days (Jun 2024) · AWS: 6 days (Dec 2026)'
              : undefined,
            plainSummary:
              'Number of calendar days that have cloud usage charges recorded in the database.',
            icon: CalendarDays,
            accent: 'amber',
            loading: dailyCost.loading,
          },
          {
            title: 'Billing Line Items',
            value: dailyCost.loading
              ? '—'
              : totalRecords !== null
                ? formatInteger(totalRecords)
                : 'No data in range',
            subtitle: 'Individual usage charges recorded',
            plainSummary:
              'How many individual cloud usage entries (like virtual machines, databases, or API calls) make up the total bill.',
            icon: Database,
            accent: 'indigo',
            loading: dailyCost.loading,
          },
        ]}
      />

      {/* Separate Daily Cloud Cost Trends: Azure & AWS */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard
          title="Azure Daily Cloud Cost Trend"
          subtitle="Daily Microsoft Azure spending from June 1 to June 19, 2024"
          insightBadge={
            azurePeak
              ? `Peak: ${formatShortDate(azurePeak.charge_date)} (${formatCurrency(azurePeak.total_effective_cost, currency)}) · Dropped to $1,131.68 on Jun 19 (partial day).`
              : undefined
          }
          plainGuide={{
            summary:
              'Shows how much Microsoft Azure cost each day during June 1–19, 2024.',
            howToRead:
              'Each point along the blue line is one day’s total Azure bill. Hover any point to see that day’s exact dollar figure.',
            takeaway:
              'Daily Azure costs stayed remarkably steady around $1,905/day except for a slight bump on June 10 and a partial day on June 19.',
          }}
        >
          {dailyCost.loading ? (
            <LoadingState />
          ) : azureDaily.length === 0 ? (
            <EmptyState
              title="No Azure billing records in selected range"
              description="Azure billing data covers June 1–19, 2024."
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
                  label: 'Azure Daily Spend',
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
          subtitle="Daily Amazon AWS activity (Dec 9–14, 2026) — switch between price before credits and final bill"
          insightBadge="Gross List shows what AWS usage would cost without free-tier credits ($0.001217 total); Net Effective is the final bill after credits."
          plainGuide={{
            summary:
              'Tracks daily activity on the Amazon AWS account during December 9–14, 2026.',
            howToRead:
              'Use "Before Credits" to see daily usage value, or "After Credits" to see the final net bill (which sits near $0 thanks to AWS free-tier credits).',
            takeaway:
              'Even at its busiest (Dec 12), AWS usage was fractions of a cent and fully covered by free-tier credits.',
          }}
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
                Before Credits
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
                After Credits
              </button>
            </div>
          }
        >
          {dailyCost.loading ? (
            <LoadingState />
          ) : awsDaily.length === 0 ? (
            <EmptyState
              title="No AWS billing records in selected range"
              description="AWS billing data covers December 9–14, 2026."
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
                      ? 'AWS Pre-Credit List Cost'
                      : 'AWS Final Net Cost',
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
          subtitle="Share of total cloud bill between Azure and AWS"
          plainGuide={{
            summary:
              'Shows how the total cloud spending splits between Microsoft Azure and Amazon AWS.',
            howToRead:
              'Look at the percentage on the right of each provider card below the ring.',
            takeaway:
              'Azure represents virtually 100% of billed spend; AWS had 163 small free-tier entries.',
          }}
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
          subtitle="Total cloud spending grouped by calendar month"
          plainGuide={{
            summary:
              'Compares total cloud spending across each calendar month present in the data.',
            howToRead:
              'Each vertical bar represents one billing month. Hover a bar to see the exact monthly total.',
            takeaway:
              'June 2024 holds the Azure Enterprise Agreement spend; December 2026 reflects only the small AWS free-tier sample.',
          }}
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
              valueLabel="Monthly Spend"
              height={300}
              barColor={CHART_COLORS.indigo}
              axisFormatter={(val) => formatCompactCurrency(val, currency)}
              valueFormatter={(val) => formatCurrency(val, currency)}
            />
          )}
        </SectionCard>

        <SectionCard
          title="Daily Billing Record Volume"
          subtitle="How many individual charge lines were processed each day"
          plainGuide={{
            summary:
              'Shows the number of individual cloud usage events recorded each day (not the dollar price, just activity count).',
            howToRead:
              'Higher peaks mean thousands of small storage, network, or compute events were logged that day.',
            takeaway:
              'Up to 7,791 separate usage records happen per day on Azure, showing why automated normalization is essential.',
          }}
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
                  label: 'Charge Line Items',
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
        subtitle="Which cloud products cost the most across all providers"
        insightBadge={
          topServices.length > 0
            ? `Most expensive product: ${topServices[0].service_name} (${formatCurrency(topServices[0].total_effective_cost, currency)}), followed by ${topServices[1]?.service_name ?? 'SQL'} (${formatCurrency(topServices[1]?.total_effective_cost, currency)}).`
            : undefined
        }
        plainGuide={{
          summary:
            'Ranks your top 8 cloud products from most expensive to least expensive.',
          howToRead:
            'Longer blue bars indicate products that consume a larger share of the budget. Hover a bar for exact dollars.',
          takeaway:
            'Microsoft.Fabric, Microsoft.Sql, and Microsoft.Compute drive the vast majority of cloud expenditure.',
        }}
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
            valueLabel="Total Spend"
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
        subtitle="Which cloud subscriptions / team accounts spent the most"
        insightBadge={
          topAccounts.length > 0
            ? `Top subscription (${topAccounts[0].account_label}) accounts for ${formatCurrency(topAccounts[0].total_effective_cost, currency)} of total spend.`
            : undefined
        }
        plainGuide={{
          summary:
            'Shows which individual cloud subscriptions or team accounts generated the highest bills.',
          howToRead:
            'Each label shows the cloud provider and the last characters of the subscription ID. Hover any bar to see the full account ID and dollar amount.',
          takeaway:
            'Cloud spending is heavily concentrated in just 4–5 subscriptions out of 13 total accounts.',
        }}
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
            valueLabel="Account Spend"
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
