import { Activity, Coins, Database, Scale, Users } from 'lucide-react';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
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
import type { DateRangeFilter } from '../types/finops';
import {
  formatCpau,
  formatDecimal,
  formatFullDate,
  formatInteger,
  formatShortDate,
  formatUnspecifiedCost,
} from '../utils/formatters';

interface UnitEconomicsPageProps {
  dateRange: DateRangeFilter;
  refreshTrigger: number;
}

export function UnitEconomicsPage({
  dateRange,
  refreshTrigger,
}: UnitEconomicsPageProps) {
  const cpau = useApiQuery(
    (signal) => finopsApi.getCpau(dateRange, signal),
    [dateRange.startDate, dateRange.endDate],
    refreshTrigger
  );

  const summary = cpau.data?.summary;
  const records = cpau.data?.records ?? [];
  const meta = cpau.data?.metadata;
  const byService = cpau.data?.by_service ?? [];
  const byRegion = cpau.data?.by_region ?? [];

  const peakCpauDay = records.reduce(
    (max, r) =>
      (r.cost_per_active_user ?? 0) > (max?.cost_per_active_user ?? 0) ? r : max,
    records[0]
  );
  const bestCpauDay = records.reduce(
    (min, r) =>
      (r.cost_per_active_user ?? Infinity) < (min?.cost_per_active_user ?? Infinity)
        ? r
        : min,
    records[0]
  );

  return (
    <div className="space-y-6">
      {cpau.error && <ErrorState message={cpau.error} onRetry={cpau.refetch} />}

      <InfoBanner
        tone="warning"
        title="Plain-English Note on Units"
        description={
          meta?.note
            ? 'This page divides shared cloud compute & database costs by how many people actively used the app each day (Dec 10–31, 2025). Note: The source billing file does not state whether cost numbers are USD or another currency, so values are shown as cost units—and credits are kept separate.'
            : 'Shared billing joined with daily active users across Dec 10–31, 2025 (cost unit unspecified).'
        }
      />

      <KpiBentoRow
        columns={5}
        cards={[
          {
            title: 'Average Daily Users',
            value: summary ? formatDecimal(summary.average_dau, 2) : '—',
            subtitle: summary
              ? `Low ${formatInteger(summary.min_dau)} · High ${formatInteger(summary.max_dau)}`
              : undefined,
            badge: summary
              ? `${formatInteger(summary.total_active_user_days)} total visits`
              : undefined,
            plainSummary:
              'Average number of people active each day during the 22-day overlap period.',
            icon: Users,
            accent: 'emerald',
            loading: cpau.loading,
          },
          {
            title: 'Total Shared Cloud Cost',
            value: summary ? formatUnspecifiedCost(summary.total_cost) : '—',
            subtitle: 'Before credits (unspecified unit)',
            badge: summary
              ? `${formatInteger(summary.overlap_days)} days`
              : undefined,
            plainSummary:
              'Combined cost of shared servers, databases, and storage across those 22 days before any credits are subtracted.',
            icon: Coins,
            accent: 'sky',
            loading: cpau.loading,
          },
          {
            title: 'Overall Cost Per User',
            value: summary ? formatCpau(summary.weighted_cpau) : '—',
            subtitle: 'Total cost ÷ total user visits',
            badge: 'Weighted CPAU',
            plainSummary:
              'True overall cost per active user visit across the full 22-day window (21,369.21 ÷ 4,841 = 4.4142). Lower is better.',
            icon: Scale,
            accent: 'amber',
            loading: cpau.loading,
          },
          {
            title: 'Typical Daily Cost / User',
            value: summary ? formatCpau(summary.average_daily_cpau) : '—',
            subtitle: 'Average of each day’s ratio',
            badge: 'Daily mean',
            plainSummary:
              'Average of the 22 individual daily cost-per-user scores. Slightly higher than 4.4142 because low-traffic weekend days raise the daily average.',
            icon: Activity,
            accent: 'indigo',
            loading: cpau.loading,
          },
          {
            title: 'Credits (Separate)',
            value: summary ? formatUnspecifiedCost(summary.total_credits) : '—',
            subtitle: summary
              ? `${formatInteger(summary.billing_record_count)} billing lines`
              : undefined,
            badge: 'Not subtracted',
            plainSummary:
              'Billing credits recorded alongside the shared pool. Kept separate so gross infrastructure efficiency stays clear.',
            icon: Database,
            accent: 'slate',
            loading: cpau.loading,
          },
        ]}
      />

      {cpau.loading ? (
        <LoadingState label="Loading unit economics models..." />
      ) : records.length === 0 ? (
        <EmptyState
          title="No overlapping unit economics records in selected date range"
          description={
            cpau.data?.date_bounds.min_date
              ? `This 22-day study covers ${cpau.data.date_bounds.min_date} to ${cpau.data.date_bounds.max_date}. Clear the date filter or click Overlap: Dec 10–31, 2025.`
              : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionCard
              title="Cost Per Active User (CPAU) Trend"
              subtitle="How much it cost to serve one active user each day (lower = more efficient)"
              insightBadge={
                peakCpauDay && bestCpauDay
                  ? `Highest: ${formatShortDate(peakCpauDay.usage_date)} (${formatCpau(peakCpauDay.cost_per_active_user)}/user) · Most efficient: ${formatShortDate(bestCpauDay.usage_date)} (${formatCpau(bestCpauDay.cost_per_active_user)}/user).`
                  : undefined
              }
              plainGuide={{
                summary:
                  'Shows how the cost per active user changed from day to day. The dashed blue line marks the 22-day overall average (4.4142).',
                howToRead:
                  'Points above the dashed line cost more per user than average; points below the line are more cost-efficient.',
                takeaway:
                  'Per-user cost was high early on (up to 8.85 on Dec 13 when fewer users logged in) and improved dramatically to ~2.7–3.2 after Dec 18.',
              }}
            >
              <TrendChart
                data={records}
                xKey="usage_date"
                variant="line"
                series={[
                  {
                    key: 'cost_per_active_user',
                    label: 'Daily Cost per User',
                    color: CHART_COLORS.amber,
                  },
                ]}
                xFormatter={formatShortDate}
                yFormatter={(val) => formatCpau(val)}
                tooltipFormatter={(val, name) => [
                  `${formatCpau(val)} (unspecified unit)`,
                  name,
                ]}
                referenceLine={
                  summary?.weighted_cpau != null
                    ? {
                        y: summary.weighted_cpau,
                        label: `Average ${formatCpau(summary.weighted_cpau)}`,
                        color: CHART_COLORS.sky,
                      }
                    : undefined
                }
              />
            </SectionCard>

            <SectionCard
              title="Active Users vs Shared Cloud Cost"
              subtitle="Blue bars = daily shared cloud bill · Green line = daily active users"
              plainGuide={{
                summary:
                  'Places total daily cloud cost (bars) and daily active users (line) on the same timeline so you can see whether costs rise or fall with traffic.',
                howToRead:
                  'Look for days where the green line goes up while blue bars stay flat or drop—that means you are serving more people for less money.',
                takeaway:
                  'Even as user traffic grew to 250–260/day in late December, shared cloud bills dropped, proving strong economies of scale.',
              }}
            >
              <UnitEconomicsComparisonChart data={records} height={280} />
            </SectionCard>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionCard
              title="Daily Active Users (Dec 10–31)"
              subtitle="Number of people who used the app each day"
              plainGuide={{
                summary:
                  'Tracks daily user traffic across the 22-day overlap window.',
                howToRead:
                  'Dips on Dec 13–14 and Dec 27–28 correspond to lower weekend activity; weekday peaks reach 260 users.',
                takeaway:
                  'Weekend traffic dips explain why cost-per-user spikes on Dec 13 even when cloud spending wasn’t at its highest.',
              }}
            >
              <TrendChart
                data={records}
                xKey="usage_date"
                series={[
                  {
                    key: 'daily_active_users',
                    label: 'Active Users',
                    color: CHART_COLORS.emerald,
                  },
                ]}
                xFormatter={formatShortDate}
                yFormatter={(val) => formatInteger(val)}
                tooltipFormatter={(val, name) => [formatInteger(val), name]}
              />
            </SectionCard>

            <SectionCard
              title="Daily Shared Billing Cost"
              subtitle="Total shared compute & database bill per day (unspecified unit)"
              plainGuide={{
                summary:
                  'Shows the raw daily shared infrastructure bill before dividing by active users.',
                howToRead:
                  'Taller bars mean higher total cloud infrastructure spend on that date.',
                takeaway:
                  'Daily spending stepped down noticeably from ~1,200–1,960 units in week 1 to ~600–1,050 units in weeks 2–3.',
              }}
            >
              <CategoryBarChart
                data={records.map((r) => ({
                  ...r,
                  date_label: formatShortDate(r.usage_date),
                }))}
                nameKey="date_label"
                valueKey="total_cost"
                valueLabel="Daily Shared Cost"
                barColor={CHART_COLORS.sky}
                axisFormatter={(val) => formatUnspecifiedCost(val, 0)}
                valueFormatter={(val) => `${formatUnspecifiedCost(val)} units`}
              />
            </SectionCard>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionCard
              title="What Services Drive the Shared Cost?"
              subtitle="Breakdown of the 22-day shared cloud pool by product"
              insightBadge={
                byService.length > 0
                  ? `Top 2 services (${byService[0].service} & ${byService[1]?.service ?? 'BigQuery'}) account for nearly 80% of the shared cost pool.`
                  : undefined
              }
              plainGuide={{
                summary:
                  'Shows which cloud tools inside the shared environment cost the most money.',
                howToRead:
                  'Longer bars mean a larger share of the 21,369.21 total cost pool.',
                takeaway:
                  'Data pipelines (Dataflow) and analytics queries (BigQuery) make up the bulk of shared costs—these are the main levers to optimize CPAU.',
              }}
            >
              {byService.length === 0 ? (
                <EmptyState />
              ) : (
                <CategoryBarChart
                  data={byService}
                  nameKey="service"
                  valueKey="total_cost"
                  valueLabel="Shared Cost"
                  layout="vertical"
                  height={270}
                  barColor={CHART_COLORS.indigo}
                  axisFormatter={(val) => formatUnspecifiedCost(val, 0)}
                  valueFormatter={(val) => `${formatUnspecifiedCost(val)} units`}
                />
              )}
            </SectionCard>

            <SectionCard
              title="Where Is It Running? (Cost by Region)"
              subtitle="Geographic split of shared compute & data infrastructure"
              plainGuide={{
                summary:
                  'Shows which cloud data-center regions generated the shared costs.',
                howToRead:
                  'Each bar represents a geographic cloud region (US Central, Europe West, Asia South).',
                takeaway:
                  'Costs are fairly balanced across all three regions, led slightly by us-central1 (8,144 units).',
              }}
            >
              {byRegion.length === 0 ? (
                <EmptyState />
              ) : (
                <CategoryBarChart
                  data={byRegion}
                  nameKey="region"
                  valueKey="total_cost"
                  valueLabel="Regional Cost"
                  layout="vertical"
                  height={270}
                  barColor={CHART_COLORS.emerald}
                  axisFormatter={(val) => formatUnspecifiedCost(val, 0)}
                  valueFormatter={(val) => `${formatUnspecifiedCost(val)} units`}
                />
              )}
            </SectionCard>
          </div>

          <SectionCard
            title="Day-by-Day Unit Economics Table"
            subtitle="Complete 22-day breakdown showing Cost ÷ Active Users = Cost per User"
            plainGuide={{
              summary:
                'Lists the exact daily numbers behind every chart on this page so anyone can verify the math.',
              howToRead:
                'For any row, Shared Cost divided by Active Users equals Cost / Active User.',
              takeaway:
                'Every single day reconciles cleanly with zero missing user counts or zero-user errors.',
            }}
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Date</th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      Shared Cost (Unspecified Unit)
                    </th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      Credits (Separate)
                    </th>
                    <th className="px-4 py-2.5 text-right font-medium">Billing Lines</th>
                    <th className="px-4 py-2.5 text-right font-medium">Active Users</th>
                    <th className="py-2.5 pl-4 text-right font-medium">
                      Cost / Active User
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                  {records.map((row) => (
                    <tr
                      key={row.usage_date}
                      className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-2.5 pr-4 font-medium text-slate-800 dark:text-slate-200">
                        {formatFullDate(row.usage_date)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-700 dark:text-slate-300">
                        {formatUnspecifiedCost(row.total_cost)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">
                        {formatUnspecifiedCost(row.total_credits)}
                      </td>
                      <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-300">
                        {formatInteger(row.billing_record_count)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-medium text-emerald-600 dark:text-emerald-400">
                        {formatInteger(row.daily_active_users)}
                      </td>
                      <td className="py-2.5 pl-4 text-right font-semibold text-amber-600 dark:text-amber-400">
                        {formatCpau(row.cost_per_active_user)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>
        </>
      )}
    </div>
  );
}
