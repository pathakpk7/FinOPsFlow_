import { Activity, Coins, Database, Scale, Users } from 'lucide-react';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
import { TrendChart } from '../components/charts/TrendChart';
import { UnitEconomicsComparisonChart } from '../components/charts/UnitEconomicsComparisonChart';
import { KpiCard } from '../components/shared/KpiCard';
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

  return (
    <div className="space-y-6">
      {cpau.error && <ErrorState message={cpau.error} onRetry={cpau.refetch} />}

      <InfoBanner
        tone="warning"
        title="Cost Unit & Accounting Treatment"
        description={
          meta?.note ??
          'Unit economics joins shared billing with validated Daily Active Users across the 22-day overlap window. The source dataset does not specify a currency unit, and billing credits are retained separately.'
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          title="Average Daily Active Users"
          value={summary ? formatDecimal(summary.average_dau, 2) : '—'}
          subtitle={
            summary
              ? `Min ${formatInteger(summary.min_dau)} · Max ${formatInteger(summary.max_dau)}`
              : undefined
          }
          badge={
            summary
              ? `${formatInteger(summary.total_active_user_days)} user-days`
              : undefined
          }
          icon={Users}
          accent="emerald"
          loading={cpau.loading}
        />

        <KpiCard
          title="Total Shared Billing Cost"
          value={summary ? formatUnspecifiedCost(summary.total_cost) : '—'}
          subtitle="Gross shared cost (unspecified unit)"
          badge={
            summary
              ? `${formatInteger(summary.overlap_days)} overlap days`
              : undefined
          }
          icon={Coins}
          accent="sky"
          loading={cpau.loading}
        />

        <KpiCard
          title="Weighted CPAU"
          value={summary ? formatCpau(summary.weighted_cpau) : '—'}
          subtitle="Total cost / total active user-days"
          badge="Unspecified unit"
          icon={Scale}
          accent="amber"
          loading={cpau.loading}
        />

        <KpiCard
          title="Average Daily CPAU"
          value={summary ? formatCpau(summary.average_daily_cpau) : '—'}
          subtitle="Mean of daily cost / DAU"
          badge="Unspecified unit"
          icon={Activity}
          accent="indigo"
          loading={cpau.loading}
        />

        <KpiCard
          title="Credits (Retained Separately)"
          value={summary ? formatUnspecifiedCost(summary.total_credits) : '—'}
          subtitle={
            summary
              ? `${formatInteger(summary.billing_record_count)} billing records`
              : undefined
          }
          badge="Not netted"
          icon={Database}
          accent="slate"
          loading={cpau.loading}
        />
      </div>

      {cpau.loading ? (
        <LoadingState label="Loading unit economics models..." />
      ) : records.length === 0 ? (
        <EmptyState
          title="No overlapping unit economics records in selected date range"
          description={
            cpau.data?.date_bounds.min_date
              ? `Validated unit economics data spans ${cpau.data.date_bounds.min_date} to ${cpau.data.date_bounds.max_date}. Clear the date filter or select that overlap window.`
              : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionCard
              title="Cost Per Active User (CPAU) Trend"
              subtitle="Daily CPAU trajectory against weighted baseline (unspecified unit)"
            >
              <TrendChart
                data={records}
                xKey="usage_date"
                variant="line"
                series={[
                  {
                    key: 'cost_per_active_user',
                    label: 'Daily CPAU',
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
                        label: `Weighted ${formatCpau(summary.weighted_cpau)}`,
                        color: CHART_COLORS.sky,
                      }
                    : undefined
                }
              />
            </SectionCard>

            <SectionCard
              title="DAU vs Shared Billing Cost"
              subtitle="Daily shared expenditure correlated with active user volume"
            >
              <UnitEconomicsComparisonChart data={records} height={280} />
            </SectionCard>
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionCard
              title="Daily Active Users (Overlap Window)"
              subtitle="Distinct active users across the 22 overlapping days"
            >
              <TrendChart
                data={records}
                xKey="usage_date"
                series={[
                  {
                    key: 'daily_active_users',
                    label: 'Daily Active Users',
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
              subtitle="Gross daily cost allocated across active users (unspecified unit)"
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
              title="Shared Cost Drivers by Service"
              subtitle="Infrastructure services contributing to the 22-day shared cost pool (unspecified unit)"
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
              title="Shared Cost by Region"
              subtitle="Regional distribution of shared compute and data infrastructure (unspecified unit)"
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
            title="Daily Unit Economics Ledger"
            subtitle="Reconciled daily cost, credits, active users, and CPAU (Dec 10–31, 2025)"
          >
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-4 font-medium">Usage Date</th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      Shared Cost (Unspecified Unit)
                    </th>
                    <th className="px-4 py-2.5 text-right font-medium">
                      Credits (Separate)
                    </th>
                    <th className="px-4 py-2.5 text-right font-medium">Billing Records</th>
                    <th className="px-4 py-2.5 text-right font-medium">DAU</th>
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
