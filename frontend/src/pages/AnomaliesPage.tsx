import { useState } from 'react';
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
import type { AnomalySeverity } from '../types/finops';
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

const SEVERITY_BADGE_CLASSES: Record<AnomalySeverity, string> = {
  critical: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30',
  high: 'bg-orange-500/15 text-orange-600 dark:text-orange-300 border border-orange-500/30',
  medium: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border border-amber-500/30',
  low: 'bg-sky-500/15 text-sky-600 dark:text-sky-300 border border-sky-500/30',
  normal: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border border-slate-500/20',
};

export function AnomaliesPage({ refreshTrigger }: AnomaliesPageProps) {
  const [metricFilter, setMetricFilter] = useState<'all' | 'cloud' | 'cpau'>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | AnomalySeverity>('all');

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
  const anomalySummary = anomalies.data?.summary;
  const cloudDays = anomalies.data?.cloud_cost_anomalies ?? [];
  const cpauDays = anomalies.data?.cpau_anomalies ?? [];
  const cloudOutliers = cloudDays.filter((d) => d.is_outlier);
  const cpauOutliers = cpauDays.filter((d) => d.is_outlier);

  const filteredCloudOutliers = cloudOutliers.filter(
    (row) =>
      (metricFilter === 'all' || metricFilter === 'cloud') &&
      (severityFilter === 'all' || (row.severity ?? 'medium') === severityFilter)
  );
  const filteredCpauOutliers = cpauOutliers.filter(
    (row) =>
      (metricFilter === 'all' || metricFilter === 'cpau') &&
      (severityFilter === 'all' || (row.severity ?? 'medium') === severityFilter)
  );
  const totalFiltered = filteredCloudOutliers.length + filteredCpauOutliers.length;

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
        subtitle={`Specific dates classified by severity (${anomalySummary?.detection_method ?? 'Population Z-Score |z| ≥ 1.5'})`}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 text-[11px]">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'cloud', label: 'Cloud Cost' },
                  { id: 'cpau', label: 'CPAU' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setMetricFilter(opt.id)}
                  className={`rounded-md px-2 py-1 font-medium transition ${
                    metricFilter === opt.id
                      ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter by severity"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value as 'all' | AnomalySeverity)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-1 text-[11px] font-medium text-slate-700 outline-none dark:text-slate-200"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical (|z| ≥ 3.0)</option>
              <option value="high">High (|z| ≥ 2.2)</option>
              <option value="medium">Medium (|z| ≥ 1.5)</option>
            </select>
          </div>
        }
        plainGuide={{
          summary:
            'Lists the exact calendar dates that triggered an unusual spike or dip alert, along with severity, affected scope, and deviation from average.',
          takeaway:
            'Webhook notification status is marked pending until member-1-Aasrita merges the external alerting integration into main.',
          howToRead:
            'Observed = actual value that day; Normal Avg = period baseline; Deviation = % above or below average; Z-Score (σ) = statistical distance from the mean.',
        }}
      >
        {totalFiltered === 0 ? (
          <EmptyState
            title="No anomalies match the selected filters"
            description="Adjust the metric or severity filter to inspect all tracked days."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Severity</th>
                  <th className="px-3 py-2.5 font-medium">Metric &amp; Scope</th>
                  <th className="px-3 py-2.5 font-medium">Date</th>
                  <th className="px-3 py-2.5 text-right font-medium">Observed Value</th>
                  <th className="px-3 py-2.5 text-right font-medium">Baseline Mean</th>
                  <th className="px-3 py-2.5 text-right font-medium">Deviation</th>
                  <th className="px-3 py-2.5 text-right font-medium">Z-Score</th>
                  <th className="py-2.5 pl-3 text-right font-medium">Webhook</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                {filteredCloudOutliers.map((row) => {
                  const sev = row.severity ?? 'medium';
                  return (
                    <tr
                      key={`cloud-${row.date}`}
                      className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${SEVERITY_BADGE_CLASSES[sev]}`}
                        >
                          {sev}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-sky-600 dark:text-sky-400">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Daily Cloud Cost
                            <span className="block text-[10px] font-normal text-slate-500 dark:text-slate-400">
                              {row.provider ?? 'Azure'} · {row.resource ?? 'All Daily Charges'}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                        {formatFullDate(row.date)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                        {formatCurrency(row.actual_value, row.billing_currency)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-500 dark:text-slate-400">
                        {formatCurrency(row.baseline_mean, row.billing_currency)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-amber-600 dark:text-amber-400">
                        {(row.pct_deviation ?? 0) >= 0 ? '+' : ''}
                        {formatDecimal(row.pct_deviation, 2)}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-amber-600 dark:text-amber-400">
                        {(row.z_score ?? 0) >= 0 ? '+' : ''}
                        {formatDecimal(row.z_score, 2)}σ
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <span className="inline-block rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                          {row.notification_status ?? 'Pending'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {filteredCpauOutliers.map((row) => {
                  const sev = row.severity ?? 'medium';
                  return (
                    <tr
                      key={`cpau-${row.date}`}
                      className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${SEVERITY_BADGE_CLASSES[sev]}`}
                        >
                          {sev}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-amber-600 dark:text-amber-400">
                        <span className="inline-flex items-center gap-1.5">
                          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            Daily CPAU (DAU {formatInteger(row.daily_active_users)})
                            <span className="block text-[10px] font-normal text-slate-500 dark:text-slate-400">
                              {row.provider ?? 'Shared Pool'} · {row.resource ?? 'Shared Billing / DAU'}
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-800 dark:text-slate-200">
                        {formatFullDate(row.date)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                        {formatCpau(row.actual_value)} (unspecified)
                      </td>
                      <td className="px-3 py-2.5 text-right text-slate-500 dark:text-slate-400">
                        {formatCpau(row.baseline_mean)}
                      </td>
                      <td className="px-3 py-2.5 text-right text-amber-600 dark:text-amber-400">
                        {(row.pct_deviation ?? 0) >= 0 ? '+' : ''}
                        {formatDecimal(row.pct_deviation, 2)}%
                      </td>
                      <td className="px-3 py-2.5 text-right font-semibold text-amber-600 dark:text-amber-400">
                        {(row.z_score ?? 0) >= 0 ? '+' : ''}
                        {formatDecimal(row.z_score, 2)}σ
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <span className="inline-block rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-1.5 py-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                          {row.notification_status ?? 'Pending'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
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
