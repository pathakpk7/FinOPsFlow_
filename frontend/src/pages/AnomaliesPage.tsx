import { AlertTriangle, FolderKanban, ShieldAlert, Tag, TrendingUp } from 'lucide-react';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
import { TrendChart } from '../components/charts/TrendChart';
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
import {
  formatCompactCurrency,
  formatCpau,
  formatCurrency,
  formatDecimal,
  formatFullDate,
  formatInteger,
  formatShortDate,
} from '../utils/formatters';

interface AnomaliesPageProps {
  refreshTrigger: number;
}

export function AnomaliesPage({ refreshTrigger }: AnomaliesPageProps) {
  const anomalies = useApiQuery(
    (signal) => finopsApi.getAnomalies(signal),
    [],
    refreshTrigger
  );
  const chargeBreakdown = useApiQuery(
    (signal) => finopsApi.getChargeBreakdown(signal),
    [],
    refreshTrigger
  );

  const error = anomalies.error || chargeBreakdown.error;
  const cloudDays = anomalies.data?.cloud_cost_anomalies ?? [];
  const cpauDays = anomalies.data?.cpau_anomalies ?? [];
  const cloudOutliers = cloudDays.filter((d) => d.is_outlier);
  const cpauOutliers = cpauDays.filter((d) => d.is_outlier);
  const currency = cloudDays[0]?.billing_currency ?? 'USD';

  const cloudMean = cloudDays[0]?.baseline_mean ?? null;
  const cpauMean = cpauDays[0]?.baseline_mean ?? null;

  const costCenters = chargeBreakdown.data?.cost_centers ?? [];
  const resourceGroups = (chargeBreakdown.data?.resource_groups ?? []).slice(0, 10);

  return (
    <div className="space-y-6">
      {error && (
        <ErrorState
          message={error}
          onRetry={() => {
            anomalies.refetch();
            chargeBreakdown.refetch();
          }}
        />
      )}

      <InfoBanner
        title="Statistical Outlier & Tagging Governance"
        description="Outliers are computed directly from the analytical database using population standard deviation (|z-score| >= 1.5) over active billing days and CPAU days, paired with Cost Center and Resource Group tagging hygiene."
      />

      <KpiBentoRow
        columns={4}
        cards={[
          {
            title: 'Cloud Cost Outliers',
            value: anomalies.loading ? '—' : formatInteger(cloudOutliers.length),
            subtitle:
              cloudMean !== null
                ? `Baseline mean: ${formatCurrency(cloudMean, currency)} / day`
                : undefined,
            badge: '|z| >= 1.5',
            icon: AlertTriangle,
            accent: 'amber',
            loading: anomalies.loading,
          },
          {
            title: 'CPAU Outliers',
            value: anomalies.loading ? '—' : formatInteger(cpauOutliers.length),
            subtitle:
              cpauMean !== null
                ? `Baseline mean: ${formatCpau(cpauMean)}`
                : undefined,
            badge: '|z| >= 1.5',
            icon: TrendingUp,
            accent: 'sky',
            loading: anomalies.loading,
          },
          {
            title: 'Cost Center Tags',
            value: chargeBreakdown.loading
              ? '—'
              : formatInteger(costCenters.length),
            subtitle: 'Includes case-variant tags (ACM9000 / acm9000)',
            icon: Tag,
            accent: 'indigo',
            loading: chargeBreakdown.loading,
          },
          {
            title: 'Top Resource Groups',
            value: chargeBreakdown.loading
              ? '—'
              : formatInteger(resourceGroups.length),
            subtitle: 'Leading Azure resource groups by spend',
            icon: FolderKanban,
            accent: 'emerald',
            loading: chargeBreakdown.loading,
          },
        ]}
      />

      {anomalies.loading ? (
        <LoadingState label="Computing statistical spend anomalies..." />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <SectionCard
            title="Cloud Daily Spend vs Baseline"
            subtitle="Active Azure billing days compared against daily mean ($1,906.03)"
          >
            {cloudDays.length === 0 ? (
              <EmptyState />
            ) : (
              <TrendChart
                data={cloudDays}
                xKey="date"
                variant="line"
                series={[
                  {
                    key: 'actual_value',
                    label: 'Daily Effective Cost',
                    color: CHART_COLORS.sky,
                  },
                ]}
                xFormatter={formatShortDate}
                yFormatter={(val) => formatCurrency(val, currency, 0)}
                tooltipFormatter={(val, name) => [formatCurrency(val, currency), name]}
                referenceLine={
                  cloudMean !== null
                    ? {
                        y: cloudMean,
                        label: `Mean ${formatCurrency(cloudMean, currency)}`,
                        color: CHART_COLORS.amber,
                      }
                    : undefined
                }
              />
            )}
          </SectionCard>

          <SectionCard
            title="CPAU Anomaly Trajectory"
            subtitle="Daily cost per active user against 22-day mean (unspecified unit)"
          >
            {cpauDays.length === 0 ? (
              <EmptyState />
            ) : (
              <TrendChart
                data={cpauDays}
                xKey="date"
                variant="line"
                series={[
                  {
                    key: 'actual_value',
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
                  cpauMean !== null
                    ? {
                        y: cpauMean,
                        label: `Mean ${formatCpau(cpauMean)}`,
                        color: CHART_COLORS.sky,
                      }
                    : undefined
                }
              />
            )}
          </SectionCard>
        </div>
      )}

      {/* Detected Outliers Table */}
      <SectionCard
        title="Detected Statistical Outliers & Spikes"
        subtitle="Days exceeding 1.5 standard deviations from the period mean"
      >
        {cloudOutliers.length === 0 && cpauOutliers.length === 0 ? (
          <EmptyState
            title="No statistical outliers detected"
            description="All tracked days fall within 1.5 standard deviations of the period mean."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Metric</th>
                  <th className="px-4 py-2.5 font-medium">Date</th>
                  <th className="px-4 py-2.5 text-right font-medium">Observed Value</th>
                  <th className="px-4 py-2.5 text-right font-medium">Baseline Mean</th>
                  <th className="px-4 py-2.5 text-right font-medium">Deviation</th>
                  <th className="py-2.5 pl-4 text-right font-medium">Z-Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                {cloudOutliers.map((row) => (
                  <tr
                    key={`cloud-${row.date}`}
                    className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-2.5 pr-4 font-semibold text-sky-600 dark:text-sky-400">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Daily Cloud Cost
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                      {formatFullDate(row.date)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                      {formatCurrency(row.actual_value, row.billing_currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">
                      {formatCurrency(row.baseline_mean, row.billing_currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-amber-600 dark:text-amber-400">
                      {(row.pct_deviation ?? 0) >= 0 ? '+' : ''}
                      {formatDecimal(row.pct_deviation, 2)}%
                    </td>
                    <td className="py-2.5 pl-4 text-right font-semibold text-amber-600 dark:text-amber-400">
                      {(row.z_score ?? 0) >= 0 ? '+' : ''}
                      {formatDecimal(row.z_score, 2)}σ
                    </td>
                  </tr>
                ))}
                {cpauOutliers.map((row) => (
                  <tr
                    key={`cpau-${row.date}`}
                    className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-2.5 pr-4 font-semibold text-amber-600 dark:text-amber-400">
                      <span className="inline-flex items-center gap-1.5">
                        <ShieldAlert className="h-3.5 w-3.5" />
                        Daily CPAU (DAU {formatInteger(row.daily_active_users)})
                      </span>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                      {formatFullDate(row.date)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                      {formatCpau(row.actual_value)} (unspecified)
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-500 dark:text-slate-400">
                      {formatCpau(row.baseline_mean)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-amber-600 dark:text-amber-400">
                      {(row.pct_deviation ?? 0) >= 0 ? '+' : ''}
                      {formatDecimal(row.pct_deviation, 2)}%
                    </td>
                    <td className="py-2.5 pl-4 text-right font-semibold text-amber-600 dark:text-amber-400">
                      {(row.z_score ?? 0) >= 0 ? '+' : ''}
                      {formatDecimal(row.z_score, 2)}σ
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Tagging Governance: Cost Centers & Resource Groups */}
      {chargeBreakdown.loading ? (
        <LoadingState label="Loading Cost Center & Resource Group governance..." />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <SectionCard
            title="Spend by Cost Center"
            subtitle="Highlights mixed-case tag variants (ACM9000 vs acm9000, test123 vs Test123)"
          >
            {costCenters.length === 0 ? (
              <EmptyState />
            ) : (
              <CategoryBarChart
                data={costCenters}
                nameKey="cost_center"
                valueKey="total_effective_cost"
                valueLabel="Effective Cost"
                layout="vertical"
                height={300}
                barColor={CHART_COLORS.indigo}
                axisFormatter={(val) => formatCompactCurrency(val, currency)}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />
            )}
          </SectionCard>

          <SectionCard
            title="Top Resource Groups by Effective Cost"
            subtitle="Azure resource groups ranked by effective spend"
          >
            {resourceGroups.length === 0 ? (
              <EmptyState />
            ) : (
              <CategoryBarChart
                data={resourceGroups}
                nameKey="resource_group_name"
                valueKey="total_effective_cost"
                valueLabel="Effective Cost"
                layout="vertical"
                height={300}
                barColor={CHART_COLORS.sky}
                axisFormatter={(val) => formatCompactCurrency(val, currency)}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />
            )}
          </SectionCard>
        </div>
      )}
    </div>
  );
}
