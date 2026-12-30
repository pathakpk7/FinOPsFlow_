import { Cloud, Database, Info, Layers, Server } from 'lucide-react';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
import { ProviderSharePie } from '../components/charts/ProviderSharePie';
import { KpiBentoRow } from '../components/shared/KpiCard';
import { SectionCard } from '../components/shared/SectionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/shared/StateNotice';
import { finopsApi } from '../api/finopsApi';
import { useApiQuery } from '../hooks/useApiQuery';
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
} from '../utils/formatters';

interface ProvidersPageProps {
  refreshTrigger: number;
}

export function ProvidersPage({ refreshTrigger }: ProvidersPageProps) {
  const providers = useApiQuery(
    (signal) => finopsApi.getProviders(signal),
    [],
    refreshTrigger
  );

  const records = providers.data?.records ?? [];
  const chargeCategories = providers.data?.charge_categories ?? [];
  const awsServices = providers.data?.aws_services ?? [];
  const azureServices = providers.data?.azure_services ?? [];

  const totalEffective = records.reduce((s, r) => s + (r.total_effective_cost ?? 0), 0);
  const totalRecords = records.reduce((s, r) => s + r.billing_record_count, 0);
  const totalServices = records.reduce((s, r) => s + r.service_count, 0);
  const currency = records[0]?.billing_currency ?? null;

  const awsSummary = records.find((r) => r.source_provider === 'AWS');
  const azureSummary = records.find((r) => r.source_provider === 'Azure');

  const awsCharges = chargeCategories.filter((c) => c.source_provider === 'AWS');
  const azureCharges = chargeCategories.filter((c) => c.source_provider === 'Azure');

  const awsUsage = awsCharges.find((c) => c.charge_category === 'Usage');
  const awsCredit = awsCharges.find((c) => c.charge_category === 'Credit');
  const awsTax = awsCharges.find((c) => c.charge_category === 'Tax');

  const pieData = records.map((p) => ({
    name: `${p.source_provider} (${p.provider_name})`,
    value: Math.max(0, p.total_effective_cost ?? 0),
    exactValue: p.total_effective_cost ?? 0,
    records: p.billing_record_count,
  }));

  const barData = records.map((p) => ({
    ...p,
    provider_label: `${p.source_provider} (${p.provider_name})`,
    normalized_effective_cost: Math.max(0, p.total_effective_cost ?? 0),
  }));

  const azureTopServices = Object.values(
    azureServices.reduce<
      Record<
        string,
        { service_name: string; total_effective_cost: number; billing_record_count: number }
      >
    >((acc, s) => {
      const cost = s.total_effective_cost ?? 0;
      if (cost <= 0) return acc;
      const existing = acc[s.service_name];
      if (existing) {
        existing.total_effective_cost += cost;
        existing.billing_record_count += s.billing_record_count;
      } else {
        acc[s.service_name] = {
          service_name: s.service_name,
          total_effective_cost: cost,
          billing_record_count: s.billing_record_count,
        };
      }
      return acc;
    }, {})
  )
    .sort((a, b) => b.total_effective_cost - a.total_effective_cost)
    .slice(0, 8);

  const awsListByService = Object.values(
    awsServices.reduce<
      Record<
        string,
        { service_name: string; total_list_cost: number; billing_record_count: number }
      >
    >((acc, s) => {
      const listCost = s.total_list_cost ?? 0;
      if (listCost <= 0) return acc;
      const existing = acc[s.service_name];
      if (existing) {
        existing.total_list_cost += listCost;
        existing.billing_record_count += s.billing_record_count;
      } else {
        acc[s.service_name] = {
          service_name: s.service_name,
          total_list_cost: listCost,
          billing_record_count: s.billing_record_count,
        };
      }
      return acc;
    }, {})
  ).sort((a, b) => b.total_list_cost - a.total_list_cost);

  return (
    <div className="space-y-6">
      {providers.error && (
        <ErrorState message={providers.error} onRetry={providers.refetch} />
      )}

      <KpiBentoRow
        columns={4}
        cards={[
          {
            title: 'Providers Tracked',
            value: providers.loading ? '—' : formatInteger(records.length),
            subtitle: 'Unified FOCUS 1.0 schema',
            icon: Cloud,
            accent: 'sky',
            loading: providers.loading,
          },
          {
            title: 'Combined Effective Cost',
            value: providers.loading
              ? '—'
              : formatCurrency(totalEffective, currency),
            badge: currency ?? 'Unspecified',
            icon: Server,
            accent: 'emerald',
            loading: providers.loading,
          },
          {
            title: 'Total Billing Line Items',
            value: providers.loading ? '—' : formatInteger(totalRecords),
            subtitle:
              azureSummary && awsSummary
                ? `${formatInteger(azureSummary.billing_record_count)} Azure + ${formatInteger(awsSummary.billing_record_count)} AWS CUR rows`
                : undefined,
            icon: Database,
            accent: 'indigo',
            loading: providers.loading,
          },
          {
            title: 'Distinct Services',
            value: providers.loading ? '—' : formatInteger(totalServices),
            subtitle:
              azureSummary && awsSummary
                ? `${formatInteger(azureSummary.service_count)} Azure + ${formatInteger(awsSummary.service_count)} AWS services`
                : undefined,
            icon: Layers,
            accent: 'amber',
            loading: providers.loading,
          },
        ]}
      />

      {providers.loading ? (
        <LoadingState label="Loading separate Azure & AWS analytical breakdowns..." />
      ) : records.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* Cross-Provider Overview Row */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionCard
              title="Provider Expenditure Share"
              subtitle="Combined effective cost split across Azure and AWS"
            >
              <ProviderSharePie
                data={pieData}
                currency={currency}
                height={200}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />
            </SectionCard>

            <SectionCard
              title="Provider Expenditure Comparison"
              subtitle="Total effective cost across unified cloud providers"
            >
              <CategoryBarChart
                data={barData}
                nameKey="provider_label"
                valueKey="normalized_effective_cost"
                valueLabel="Effective Cost"
                colorByProvider
                height={310}
                axisFormatter={(val) => formatCompactCurrency(val, currency)}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />
            </SectionCard>
          </div>

          {/* DEDICATED AZURE SECTION */}
          {azureSummary && (
            <section className="space-y-4 rounded-2xl border border-sky-500/25 bg-[var(--bg-card)] p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full bg-sky-400" />
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                      Azure (Microsoft) — Enterprise Agreement Breakdown
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      June 1–19, 2024 · {formatInteger(azureSummary.billing_record_count)} billing records · {formatInteger(azureSummary.service_count)} distinct services
                    </p>
                  </div>
                </div>
                <span className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-600 tabular-nums dark:text-sky-300">
                  Net Effective: {formatCurrency(azureSummary.total_effective_cost, azureSummary.billing_currency)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Azure Effective Cost</p>
                  <p className="mt-1 text-lg font-semibold text-sky-600 dark:text-sky-400">
                    {formatCurrency(azureSummary.total_effective_cost, 'USD')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Azure Billed Cost</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(azureSummary.total_billed_cost, 'USD')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Billing Records</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatInteger(azureSummary.billing_record_count)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Services / Billing Acct</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatInteger(azureSummary.service_count)} services · {formatInteger(azureSummary.billing_account_count)} acct
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                <div className="xl:col-span-3">
                  <SectionCard
                    title="Azure Top Services by Effective Cost"
                    subtitle="Leading Microsoft Azure services ranked by effective spend"
                  >
                    <CategoryBarChart
                      data={azureTopServices}
                      nameKey="service_name"
                      valueKey="total_effective_cost"
                      valueLabel="Azure Effective Cost"
                      layout="vertical"
                      height={310}
                      barColor={CHART_COLORS.sky}
                      axisFormatter={(val) => formatCompactCurrency(val, 'USD')}
                      valueFormatter={(val) => formatCurrency(val, 'USD')}
                    />
                  </SectionCard>
                </div>

                <div className="xl:col-span-2">
                  <SectionCard
                    title="Azure Charge Categories"
                    subtitle="Usage and Purchase totals in Azure EA billing"
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                            <th className="py-2 pr-3 font-medium">Category</th>
                            <th className="px-3 py-2 text-right font-medium">Rows</th>
                            <th className="py-2 pl-3 text-right font-medium">Effective Cost</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                          {azureCharges.map((row) => (
                            <tr key={row.charge_category}>
                              <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                                {row.charge_category}
                              </td>
                              <td className="px-3 py-2.5 text-right text-slate-600 dark:text-slate-300">
                                {formatInteger(row.record_count)}
                              </td>
                              <td className="py-2.5 pl-3 text-right font-semibold text-sky-600 dark:text-sky-400">
                                {formatCurrency(row.total_effective_cost, 'USD')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </SectionCard>
                </div>
              </div>
            </section>
          )}

          {/* DEDICATED AWS SECTION */}
          {awsSummary && (
            <section className="space-y-4 rounded-2xl border border-amber-500/25 bg-[var(--bg-card)] p-5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                <div className="flex items-center gap-3">
                  <span className="h-3 w-3 rounded-full bg-amber-400" />
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                      AWS (Amazon Web Services) — CUR 2.0 Breakdown
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Dec 9–14, 2026 · Account 704502241911 · {formatInteger(awsSummary.billing_record_count)} billing records · {formatInteger(awsSummary.service_count)} services
                    </p>
                  </div>
                </div>
                <span className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600 tabular-nums dark:text-amber-300">
                  Net Effective: {formatCurrency(awsSummary.total_effective_cost, awsSummary.billing_currency)}
                </span>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <p className="leading-relaxed text-amber-800/90 dark:text-amber-100/85">
                  <strong>Why AWS Net Cost Is {formatCurrency(awsSummary.total_effective_cost, 'USD')}:</strong>{' '}
                  The 163 AWS CUR rows represent free-tier / micro-API activity on a development account. Gross List Cost is{' '}
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(awsSummary.total_list_cost, 'USD')}
                  </span>{' '}
                  and Gross Usage is{' '}
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(awsUsage?.total_effective_cost, 'USD')}
                  </span>
                  , which is fully offset by{' '}
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(awsCredit?.total_effective_cost, 'USD')}
                  </span>{' '}
                  in free-tier credits ({formatInteger(awsCredit?.record_count)} rows) plus{' '}
                  {formatInteger(awsTax?.record_count)} zero-tax rows.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">
                    AWS Gross Usage ({formatInteger(awsUsage?.record_count)} rows)
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(awsUsage?.total_effective_cost, 'USD')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">
                    Free-Tier / Credits ({formatInteger(awsCredit?.record_count)} rows)
                  </p>
                  <p className="mt-1 text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(awsCredit?.total_effective_cost, 'USD')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">AWS Gross List Cost</p>
                  <p className="mt-1 text-lg font-semibold text-amber-600 dark:text-amber-400">
                    {formatCurrency(awsSummary.total_list_cost, 'USD')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Exact Net AWS Total</p>
                  <p className="mt-1 text-lg font-semibold text-amber-600 dark:text-amber-400">
                    {formatCurrency(awsSummary.total_effective_cost, 'USD')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                <div className="xl:col-span-3">
                  <SectionCard
                    title="AWS Gross List Cost by Service"
                    subtitle="Pre-credit list expenditure across non-zero AWS services (USD)"
                  >
                    {awsListByService.length === 0 ? (
                      <EmptyState />
                    ) : (
                      <CategoryBarChart
                        data={awsListByService}
                        nameKey="service_name"
                        valueKey="total_list_cost"
                        valueLabel="Gross List Cost"
                        layout="vertical"
                        height={310}
                        barColor={CHART_COLORS.amber}
                        axisFormatter={(val) => formatCompactCurrency(val, 'USD')}
                        valueFormatter={(val) => formatCurrency(val, 'USD')}
                      />
                    )}
                  </SectionCard>
                </div>

                <div className="xl:col-span-2">
                  <SectionCard
                    title="AWS Charge Categories"
                    subtitle="Usage, Credit, and Tax totals from AWS CUR 2.0"
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                            <th className="py-2 pr-3 font-medium">Category</th>
                            <th className="px-3 py-2 text-right font-medium">Rows</th>
                            <th className="px-3 py-2 text-right font-medium">Effective</th>
                            <th className="py-2 pl-3 text-right font-medium">List</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                          {awsCharges.map((row) => (
                            <tr key={row.charge_category}>
                              <td className="py-2.5 pr-3 font-medium text-slate-900 dark:text-slate-100">
                                {row.charge_category}
                              </td>
                              <td className="px-3 py-2.5 text-right text-slate-600 dark:text-slate-300">
                                {formatInteger(row.record_count)}
                              </td>
                              <td className="px-3 py-2.5 text-right font-semibold text-amber-600 dark:text-amber-400">
                                {formatCurrency(row.total_effective_cost, 'USD')}
                              </td>
                              <td className="py-2.5 pl-3 text-right text-slate-500 dark:text-slate-400">
                                {formatCurrency(row.total_list_cost, 'USD')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </SectionCard>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
