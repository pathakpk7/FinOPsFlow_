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

  const topCostCenter = costCenters[0];
  const topResourceGroup = resourceGroups[0];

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
        title="Automated Cost Spike & Tag Check"
        description="Flags days when daily cloud spend or cost per user moved unusually far away from the normal average, and highlights inconsistent department billing tags (for example uppercase ACM9000 vs lowercase acm9000)."
      />

      <KpiBentoRow
        columns={4}
        cards={[
          {
            title: 'Unusual Spend Days',
            value: anomalies.loading ? '—' : formatInteger(cloudOutliers.length),
            subtitle:
              cloudMean !== null
                ? `Normal daily avg: ${formatCurrency(cloudMean, currency)}`
                : undefined,
            badge: 'Spike check',
            plainSummary:
              'Number of days where total cloud spend jumped or dropped sharply compared to your typical daily average.',
            icon: AlertTriangle,
            accent: 'amber',
            loading: anomalies.loading,
          },
          {
            title: 'Unusual Per-User Cost Days',
            value: anomalies.loading ? '—' : formatInteger(cpauOutliers.length),
            subtitle:
              cpauMean !== null
                ? `Normal avg: ${formatCpau(cpauMean)} / user`
                : undefined,
            badge: 'Unit check',
            plainSummary:
              'Days where the shared cloud cost per active user moved unusually high or low relative to the 22-day average.',
            icon: TrendingUp,
            accent: 'sky',
            loading: anomalies.loading,
          },
          {
            title: 'Billing Tag Labels',
            value: chargeBreakdown.loading
              ? '—'
              : formatInteger(costCenters.length),
            subtitle: 'Spot split casing like ACM9000 vs acm9000',
            plainSummary:
              'Counts how many Cost Center labels appear on bills. Duplicate spellings in different letter cases split department totals apart.',
            icon: Tag,
            accent: 'indigo',
            loading: chargeBreakdown.loading,
          },
          {
            title: 'Top Project Folders',
            value: chargeBreakdown.loading
              ? '—'
              : formatInteger(resourceGroups.length),
            subtitle: 'Highest-spend Azure Resource Groups',
            plainSummary:
              'Number of top Azure Resource Groups (project folders) ranked by net cloud spend.',
            icon: FolderKanban,
            accent: 'emerald',
            loading: chargeBreakdown.loading,
          },
        ]}
      />

      {anomalies.loading ? (
        <LoadingState label="Checking for unusual spending spikes..." />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <SectionCard
            title="Daily Cloud Spend vs Normal Average"
            subtitle="Azure daily cost compared with the period average ($1,906.03)"
            insightBadge={
              cloudMean !== null
                ? `${formatInteger(cloudOutliers.length)} unusual day(s) flagged relative to the ${formatCurrency(cloudMean, currency)} daily baseline.`
                : undefined
            }
            plainGuide={{
              summary:
                'Plots each active billing day against a dashed orange line showing your typical daily spend.',
              takeaway:
                'Points far above the dashed line point to sudden usage spikes, batch jobs, or new deployments worth reviewing.',
              howToRead:
                'Blue line = actual spend on that day. Dashed amber line = normal daily average across the period.',
            }}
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
                    label: 'Daily Cloud Spend',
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
                        label: `Normal Avg ${formatCurrency(cloudMean, currency)}`,
                        color: CHART_COLORS.amber,
                      }
                    : undefined
                }
              />
            )}
          </SectionCard>

          <SectionCard
            title="Cost Per Active User vs Normal Average"
            subtitle="Daily shared cost per active user against the 22-day average (unit unspecified)"
            insightBadge={
              cpauMean !== null
                ? `${formatInteger(cpauOutliers.length)} unusual day(s) flagged relative to the ${formatCpau(cpauMean)} average cost per user.`
                : undefined
            }
            plainGuide={{
              summary:
                'Shows whether serving each active user became unusually expensive or unusually cheap on any given day.',
              takeaway:
                'A jump in this line happens when active users drop while cloud bills stay flat, or when infrastructure costs surge.',
              howToRead:
                'Amber line = cost per active user each day. Dashed blue line = 22-day average baseline.',
            }}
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
                    label: 'Cost Per User',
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
                        label: `Normal Avg ${formatCpau(cpauMean)}`,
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
        title="Flagged Unusual Days"
        subtitle="Specific dates where daily spend or per-user cost stood well above or below normal"
        plainGuide={{
          summary:
            'Lists the exact calendar dates that triggered an unusual spike or dip alert, along with how far they moved from average.',
          takeaway:
            'Use the Percentage Change column to quickly see whether a flagged day was a cost surge (+%) or a sharp drop (-%).',
          howToRead:
            'Observed = actual value that day; Normal Avg = period baseline; Deviation = % above or below average; Distance (σ) = statistical spread score.',
        }}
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
        <LoadingState label="Loading department tags and project folder spend..." />
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <SectionCard
            title="Spend by Department Cost Center Tag"
            subtitle="Spot inconsistent tag spelling (such as ACM9000 vs acm9000, or test123 vs Test123)"
            insightBadge={
              topCostCenter
                ? `Largest tagged bucket: ${topCostCenter.cost_center} (${formatCurrency(topCostCenter.total_effective_cost, currency)}).`
                : undefined
            }
            plainGuide={{
              summary:
                'Shows spending grouped by the "Cost Center" label typed onto cloud resources when teams created them.',
              takeaway:
                'Notice how uppercase and lowercase typos (like ACM9000 vs acm9000) appear on separate bars—standardizing tags fixes chargeback reporting.',
              howToRead:
                'Each bar represents one exact text tag found in the cloud billing export.',
            }}
          >
            {costCenters.length === 0 ? (
              <EmptyState />
            ) : (
              <CategoryBarChart
                data={costCenters}
                nameKey="cost_center"
                valueKey="total_effective_cost"
                valueLabel="Net Spend"
                layout="vertical"
                height={300}
                barColor={CHART_COLORS.indigo}
                axisFormatter={(val) => formatCompactCurrency(val, currency)}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />
            )}
          </SectionCard>

          <SectionCard
            title="Top Project Folders (Azure Resource Groups)"
            subtitle="Azure project containers ranked from highest to lowest spend"
            insightBadge={
              topResourceGroup
                ? `Top project folder: ${topResourceGroup.resource_group_name} (${formatCurrency(topResourceGroup.total_effective_cost, currency)}).`
                : undefined
            }
            plainGuide={{
              summary:
                'Resource Groups are folders teams use inside Microsoft Azure to organize related servers, storage, and apps.',
              takeaway:
                'Quickly pinpoints which internal team environment or project folder consumes the largest slice of Azure spend.',
              howToRead:
                'Longer bars represent more expensive project folders. Hover over a bar for exact spend.',
            }}
          >
            {resourceGroups.length === 0 ? (
              <EmptyState />
            ) : (
              <CategoryBarChart
                data={resourceGroups}
                nameKey="resource_group_name"
                valueKey="total_effective_cost"
                valueLabel="Net Spend"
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
