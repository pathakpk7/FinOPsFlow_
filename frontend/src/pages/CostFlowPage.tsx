import { useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  Layers,
  Tag,
  Wallet,
} from 'lucide-react';
import { finopsApi } from '../api/finopsApi';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
import { CostFlowSankey } from '../components/charts/CostFlowSankey';
import { KpiBentoRow } from '../components/shared/KpiCard';
import { SectionCard } from '../components/shared/SectionCard';
import {
  EmptyState,
  ErrorState,
  InfoBanner,
  LoadingState,
} from '../components/shared/StateNotice';
import { useApiQuery } from '../hooks/useApiQuery';
import type {
  CostFlowMetric,
  CostFlowView,
  DateRangeFilter,
} from '../types/finops';
import {
  formatCompactCurrency,
  formatCurrency,
  formatDecimal,
  formatInteger,
} from '../utils/formatters';

interface CostFlowPageProps {
  dateRange: DateRangeFilter;
  refreshTrigger: number;
}

const METRIC_LABELS: Record<CostFlowMetric, string> = {
  effective_cost: 'Effective Cost',
  billed_cost: 'Billed Cost',
  list_cost: 'List Cost',
};

export function CostFlowPage({ dateRange, refreshTrigger }: CostFlowPageProps) {
  const [view, setView] = useState<CostFlowView>('hierarchy');
  const [metric, setMetric] = useState<CostFlowMetric>('effective_cost');
  const [ccMode, setCcMode] = useState<'normalized' | 'raw'>('normalized');

  const flow = useApiQuery(
    (signal) => finopsApi.getCostFlow({ dateRange, metric, view }, signal),
    [dateRange.startDate, dateRange.endDate, metric, view],
    refreshTrigger
  );

  const allocation = useApiQuery(
    (signal) => finopsApi.getAllocation(dateRange, signal),
    [dateRange.startDate, dateRange.endDate],
    refreshTrigger
  );

  const error = flow.error || allocation.error;
  const currency =
    flow.data?.metadata.currency ?? allocation.data?.metadata.currency ?? null;
  const flowSummary = flow.data?.summary;
  const allocSummary = allocation.data?.summary;
  const businessUnits = allocation.data?.business_units ?? [];
  const rawCostCenters = allocation.data?.raw_cost_centers ?? [];
  const normalizedCostCenters = allocation.data?.normalized_cost_centers ?? [];
  const resourceGroups = allocation.data?.resource_groups ?? [];

  const isReconciled =
    flowSummary !== undefined && flowSummary.reconciliation_delta < 0.01;

  const activeCcChartData =
    ccMode === 'normalized'
      ? normalizedCostCenters.map((r) => ({
          label: r.label,
          total_effective_cost: r.total_effective_cost,
        }))
      : rawCostCenters.map((r) => ({
          label: `${r.cost_center} (${r.source_provider})`,
          total_effective_cost: r.total_effective_cost,
        }));

  return (
    <div className="space-y-6">
      {error && (
        <ErrorState
          message={error}
          onRetry={() => {
            flow.refetch();
            allocation.refetch();
          }}
        />
      )}

      <InfoBanner
        title="Source-Grounded Cost Flow & Allocation"
        description="Every ribbon in the Sankey diagram traces real positive billing line items from int_cloud_billing. Residual items outside Top-N are grouped into explicit 'Other' buckets so every stage reconciles to 100% of positive spend. Negative credits are tracked separately."
      />

      <KpiBentoRow
        columns={4}
        cards={[
          {
            title: `Flow Total (${METRIC_LABELS[metric]})`,
            value: flowSummary
              ? formatCurrency(flowSummary.positive_flow_total, currency)
              : '—',
            subtitle: flowSummary
              ? `Net: ${formatCurrency(flowSummary.net_total_cost, currency)}`
              : undefined,
            badge:
              flowSummary && flowSummary.negative_records > 0
                ? `${formatInteger(flowSummary.negative_records)} credits excluded`
                : 'No credits excluded',
            plainSummary:
              'Total positive spending flowing left-to-right across the Sankey diagram. Negative credit rows are displayed separately because Sankey widths require non-negative values.',
            icon: Wallet,
            accent: 'sky',
            loading: flow.loading,
          },
          {
            title: 'Flow Reconciliation',
            value: flowSummary
              ? isReconciled
                ? '100% Matched'
                : formatCurrency(flowSummary.reconciliation_delta, currency)
              : '—',
            subtitle: flowSummary
              ? `Δ ${formatCurrency(flowSummary.reconciliation_delta, currency)} across ${formatInteger(flowSummary.link_count)} paths`
              : undefined,
            badge: isReconciled ? 'Verified' : 'Check delta',
            plainSummary:
              'Confirms that the sum of all nodes and ribbons in the Sankey diagram matches the underlying DuckDB total without silent drops or double counting.',
            icon: CheckCircle2,
            accent: 'emerald',
            loading: flow.loading,
          },
          {
            title: 'Cost-Center Tag Coverage',
            value: allocSummary
              ? `${formatDecimal(allocSummary.tag_coverage_pct, 2)}%`
              : '—',
            subtitle: allocSummary
              ? `${formatInteger(allocSummary.tagged_records)} of ${formatInteger(allocSummary.total_records)} records tagged`
              : undefined,
            badge: allocSummary
              ? `${formatInteger(allocSummary.normalized_cost_center_count)} groups`
              : undefined,
            plainSummary:
              'Percentage of total effective cloud spend carrying a non-empty Cost Center billing tag in the source exports.',
            icon: Tag,
            accent: 'indigo',
            loading: allocation.loading,
          },
          {
            title: 'Case-Fragmented Tags',
            value: allocSummary
              ? formatInteger(allocSummary.fragmented_cost_center_groups)
              : '—',
            subtitle: allocSummary
              ? `${formatInteger(allocSummary.raw_cost_center_count)} raw → ${formatInteger(allocSummary.normalized_cost_center_count)} normalized`
              : undefined,
            badge: 'Tag quality',
            plainSummary:
              'Counts how many department Cost Center tags appear in multiple letter casings (for example ACM9000 vs acm9000) that fragment chargeback totals.',
            icon: Layers,
            accent: 'amber',
            loading: allocation.loading,
          },
        ]}
      />

      <SectionCard
        title="Cloud Cost Flow (Sankey Diagram)"
        subtitle={
          view === 'hierarchy'
            ? 'Provider → Cloud Account → Service Category → Service'
            : 'Provider → Service Category → Service → Top Resource'
        }
        plainGuide={{
          summary:
            'Visualizes how cloud expenditure splits from cloud providers down into accounts, service categories, services, and individual resources.',
          howToRead:
            'Hover any ribbon or bar to inspect exact dollars, share of total, and billing record counts. Click a node to focus on its upstream and downstream paths.',
          takeaway:
            'A small handful of Azure services (especially Microsoft.Fabric) and subscriptions carry the majority of total spending.',
        }}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 text-[11px]">
              {(
                [
                  { id: 'hierarchy', label: 'Account Hierarchy' },
                  { id: 'resource', label: 'Resource Flow' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setView(opt.id)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-medium transition ${
                    view === opt.id
                      ? 'bg-sky-500/15 text-sky-600 dark:text-sky-300'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <GitBranch className="h-3 w-3" />
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 text-[11px]">
              {(['effective_cost', 'billed_cost', 'list_cost'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetric(m)}
                  className={`rounded-md px-2 py-1 font-medium transition ${
                    metric === m
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {METRIC_LABELS[m].replace(' Cost', '')}
                </button>
              ))}
            </div>
          </div>
        }
      >
        {flow.loading ? (
          <LoadingState label="Building reconciled Sankey cost flow..." />
        ) : !flow.data || flow.data.nodes.length === 0 ? (
          <EmptyState
            title="No positive billing flows in selected date range"
            description="Try resetting the date filter or switching to List Cost to inspect AWS free-tier activity."
          />
        ) : (
          <div className="space-y-3">
            <CostFlowSankey
              nodes={flow.data.nodes}
              links={flow.data.links}
              columns={flow.data.metadata.columns}
              currency={currency}
              height={460}
            />
            {flowSummary && flowSummary.negative_records > 0 && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Note: {formatInteger(flowSummary.negative_records)} negative credit line
                item(s) totaling{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  {formatCurrency(flowSummary.negative_credits_excluded, currency)}
                </strong>{' '}
                are excluded from ribbon widths so Sankey flows stay non-negative; net
                total remains{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  {formatCurrency(flowSummary.net_total_cost, currency)}
                </strong>
                .
              </p>
            )}
          </div>
        )}
      </SectionCard>

      {/* Business-Unit Allocation Integration Slot */}
      {allocation.data?.metadata.business_unit_status === 'available' &&
      businessUnits.length > 0 ? (
        <SectionCard
          title="Business-Unit Cost Allocation"
          subtitle="Allocated expenditure from upstream analytical model"
        >
          <CategoryBarChart
            data={businessUnits}
            nameKey="business_unit"
            valueKey="allocated_cost"
            valueLabel="Allocated Spend"
            layout="vertical"
            height={280}
            barColor={CHART_COLORS.emerald}
            axisFormatter={(val) => formatCompactCurrency(val, currency)}
            valueFormatter={(val) => formatCurrency(val, currency)}
          />
        </SectionCard>
      ) : (
        <InfoBanner
          tone="warning"
          title="Business-Unit Allocation Model Pending Upstream Merge"
          description={
            allocation.data?.metadata.business_unit_note ??
            'Formal Business-Unit allocation outputs from member-4-BhanuPrakash are pending merge into main. No business-unit mappings have been fabricated. Below are verified source Cost Center and Resource Group dimensions.'
          }
        />
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <SectionCard
          title="Cost Center Allocation (Raw vs Normalized)"
          subtitle="Compare exact billing tags against case-insensitive grouping"
          plainGuide={{
            summary:
              'Shows how spending groups by Cost Center tag. Toggle Normalized to merge casing duplicates like ACM9000 + acm9000 without losing track of raw source labels.',
            takeaway:
              'Case normalization collapses fragmented department tags into clean totals while preserving source auditability.',
            howToRead:
              'Badges in the table below explicitly distinguish raw source tags from case-normalized groupings.',
          }}
          action={
            <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-0.5 text-[11px]">
              {(
                [
                  { id: 'normalized', label: 'Normalized' },
                  { id: 'raw', label: 'Raw Source Tags' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCcMode(opt.id)}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    ccMode === opt.id
                      ? 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300'
                      : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          }
        >
          {allocation.loading ? (
            <LoadingState label="Loading cost-center allocation..." />
          ) : activeCcChartData.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-4">
              <CategoryBarChart
                data={activeCcChartData}
                nameKey="label"
                valueKey="total_effective_cost"
                valueLabel="Effective Cost"
                layout="vertical"
                height={260}
                barColor={ccMode === 'normalized' ? CHART_COLORS.indigo : CHART_COLORS.amber}
                axisFormatter={(val) => formatCompactCurrency(val, currency)}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />

              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3 font-medium">Cost Center</th>
                      <th className="px-3 py-2 font-medium">Source Basis</th>
                      <th className="px-3 py-2 text-right font-medium">Share</th>
                      <th className="py-2 pl-3 text-right font-medium">Effective Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                    {normalizedCostCenters.map((row) => (
                      <tr
                        key={row.normalized_key}
                        className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-2 pr-3">
                          <p className="font-medium text-slate-800 dark:text-slate-100">
                            {row.label}
                          </p>
                          {row.has_case_fragmentation && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400">
                              Merged variants: {row.source_variants.join(', ')}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              row.methodology === 'case_normalized_tag'
                                ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            }`}
                          >
                            {row.methodology === 'case_normalized_tag'
                              ? 'Case-normalized'
                              : 'Source tag'}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-300">
                          {formatDecimal(row.share_pct, 2)}%
                        </td>
                        <td className="py-2 pl-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                          {formatCurrency(row.total_effective_cost, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="Top Resource Groups (Normalized)"
          subtitle="Azure project containers grouped case-insensitively with variant tracking"
          plainGuide={{
            summary:
              'Ranks the highest-spending cloud Resource Groups after combining case variants such as AHBTest and AHBTEST.',
            takeaway:
              'Use this view alongside Cost Centers to identify the project owners driving the largest share of spend.',
            howToRead:
              'Percentage share is calculated relative to total effective cost in the selected date range.',
          }}
        >
          {allocation.loading ? (
            <LoadingState label="Loading resource group allocation..." />
          ) : resourceGroups.length === 0 ? (
            <EmptyState />
          ) : (
            <div className="space-y-4">
              <CategoryBarChart
                data={resourceGroups.slice(0, 8)}
                nameKey="label"
                valueKey="total_effective_cost"
                valueLabel="Effective Cost"
                layout="vertical"
                height={260}
                barColor={CHART_COLORS.sky}
                axisFormatter={(val) => formatCompactCurrency(val, currency)}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />

              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3 font-medium">Resource Group</th>
                      <th className="px-3 py-2 text-right font-medium">Resources</th>
                      <th className="px-3 py-2 text-right font-medium">Share</th>
                      <th className="py-2 pl-3 text-right font-medium">Effective Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                    {resourceGroups.slice(0, 8).map((row) => (
                      <tr
                        key={row.normalized_key}
                        className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-2 pr-3">
                          <p className="font-medium text-slate-800 dark:text-slate-100">
                            {row.label}
                          </p>
                          {row.has_case_fragmentation && (
                            <p className="text-[10px] text-amber-600 dark:text-amber-400">
                              Merged variants: {row.source_variants.join(', ')}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-500 dark:text-slate-400">
                          {formatInteger(row.resource_count)}
                        </td>
                        <td className="px-3 py-2 text-right text-slate-600 dark:text-slate-300">
                          {formatDecimal(row.share_pct, 2)}%
                        </td>
                        <td className="py-2 pl-3 text-right font-semibold text-slate-900 dark:text-slate-100">
                          {formatCurrency(row.total_effective_cost, currency)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </SectionCard>
      </div>
    </div>
  );
}
