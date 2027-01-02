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

  const topAzureService = azureTopServices[0];
  const topAwsListService = awsListByService[0];

  return (
    <div className="space-y-6">
      {providers.error && (
        <ErrorState message={providers.error} onRetry={providers.refetch} />
      )}

      <KpiBentoRow
        columns={4}
        cards={[
          {
            title: 'Cloud Vendors Used',
            value: providers.loading ? '—' : formatInteger(records.length),
            subtitle: 'Microsoft Azure & Amazon Web Services',
            plainSummary:
              'Your company currently stores cloud billing data from two major providers: Microsoft Azure and AWS, combined into one comparable view.',
            icon: Cloud,
            accent: 'sky',
            loading: providers.loading,
          },
          {
            title: 'Combined Net Spend',
            value: providers.loading
              ? '—'
              : formatCurrency(totalEffective, currency),
            badge: currency ?? 'Unspecified',
            plainSummary:
              'Total real-world amount owed across both cloud providers after discounts and free-tier credits are subtracted.',
            icon: Server,
            accent: 'emerald',
            loading: providers.loading,
          },
          {
            title: 'Total Bill Line Items',
            value: providers.loading ? '—' : formatInteger(totalRecords),
            subtitle:
              azureSummary && awsSummary
                ? `${formatInteger(azureSummary.billing_record_count)} Azure + ${formatInteger(awsSummary.billing_record_count)} AWS rows`
                : undefined,
            plainSummary:
              'Every individual charge recorded on your cloud bills. Even tiny sub-cent AWS requests are counted here.',
            icon: Database,
            accent: 'indigo',
            loading: providers.loading,
          },
          {
            title: 'Cloud Tools Used',
            value: providers.loading ? '—' : formatInteger(totalServices),
            subtitle:
              azureSummary && awsSummary
                ? `${formatInteger(azureSummary.service_count)} Azure + ${formatInteger(awsSummary.service_count)} AWS tools`
                : undefined,
            plainSummary:
              'Count of distinct cloud products (such as storage, databases, and virtual servers) billed across Azure and AWS.',
            icon: Layers,
            accent: 'amber',
            loading: providers.loading,
          },
        ]}
      />

      {providers.loading ? (
        <LoadingState label="Loading separate Azure & AWS spending breakdowns..." />
      ) : records.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          {/* Cross-Provider Overview Row */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionCard
              title="Where the Money Goes (Azure vs AWS)"
              subtitle="Share of net cloud spending between Microsoft Azure and Amazon Web Services"
              insightBadge={
                azureSummary && awsSummary
                  ? `Azure accounts for nearly 100% of net spend (${formatCurrency(azureSummary.total_effective_cost, currency)}), while AWS credits cancel out AWS usage (${formatCurrency(awsSummary.total_effective_cost, currency)}).`
                  : undefined
              }
              plainGuide={{
                summary:
                  'This pie chart compares how much of your total cloud bill comes from Microsoft Azure versus Amazon Web Services after credits.',
                takeaway:
                  'Almost all actual cash spent goes to Azure production workloads, whereas AWS sits on a free-tier development account.',
                howToRead:
                  'Hover over a slice to inspect exact dollar totals and the number of billing rows recorded for that provider.',
              }}
            >
              <ProviderSharePie
                data={pieData}
                currency={currency}
                height={200}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />
            </SectionCard>

            <SectionCard
              title="Side-by-Side Provider Spend"
              subtitle="Net dollar total across Azure and AWS after discounts and credits"
              insightBadge={
                azureSummary && awsSummary
                  ? `Azure net spend is ${formatCurrency(azureSummary.total_effective_cost, currency)} vs AWS ${formatCurrency(awsSummary.total_effective_cost, currency)} net effective.`
                  : undefined
              }
              plainGuide={{
                summary:
                  'Compares total net cloud spending between Microsoft Azure and AWS on the same dollar scale.',
                takeaway:
                  'The AWS bar looks flat not because data is missing, but because AWS free-tier credits cover every fraction of a cent used.',
                howToRead:
                  'Taller bars mean higher net charges. Scroll down to the dedicated AWS card to see pre-credit AWS activity.',
              }}
            >
              <CategoryBarChart
                data={barData}
                nameKey="provider_label"
                valueKey="normalized_effective_cost"
                valueLabel="Net Spend"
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
                      Microsoft Azure — Production Bill Summary
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      June 1–19, 2024 · {formatInteger(azureSummary.billing_record_count)} billing line items · {formatInteger(azureSummary.service_count)} cloud services
                    </p>
                  </div>
                </div>
                <span className="rounded-lg border border-sky-500/25 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-600 tabular-nums dark:text-sky-300">
                  Net Spend: {formatCurrency(azureSummary.total_effective_cost, azureSummary.billing_currency)}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Azure Net Spend</p>
                  <p className="mt-1 text-lg font-semibold text-sky-600 dark:text-sky-400">
                    {formatCurrency(azureSummary.total_effective_cost, 'USD')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Azure Invoice Total</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(azureSummary.total_billed_cost, 'USD')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Bill Line Items</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatInteger(azureSummary.billing_record_count)}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Tools & Billing Account</p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatInteger(azureSummary.service_count)} tools · {formatInteger(azureSummary.billing_account_count)} acct
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                <div className="xl:col-span-3">
                  <SectionCard
                    title="Biggest Cost Drivers on Azure"
                    subtitle="Top 8 Microsoft Azure tools ranked from highest to lowest spend"
                    insightBadge={
                      topAzureService
                        ? `Top Azure tool: ${topAzureService.service_name} at ${formatCurrency(topAzureService.total_effective_cost, 'USD')}.`
                        : undefined
                    }
                    plainGuide={{
                      summary:
                        'Shows which Microsoft Azure products consumed the largest share of your Azure budget.',
                      takeaway:
                        'Focusing optimization or reserved capacity on the top two or three bars delivers the fastest savings.',
                      howToRead:
                        'Longer bars mean higher spending. Hover over any bar to read its exact dollar cost.',
                    }}
                  >
                    <CategoryBarChart
                      data={azureTopServices}
                      nameKey="service_name"
                      valueKey="total_effective_cost"
                      valueLabel="Azure Net Spend"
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
                    title="Azure Charge Types"
                    subtitle="Pay-as-you-go usage vs upfront software or plan purchases"
                    plainGuide={{
                      summary:
                        'Splits your Azure bill into ongoing resource usage ("Usage") and one-time or recurring plan fees ("Purchase").',
                      takeaway:
                        'Helps finance distinguish day-to-day infrastructure running costs from flat software purchases.',
                    }}
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                            <th className="py-2 pr-3 font-medium">Charge Type</th>
                            <th className="px-3 py-2 text-right font-medium">Line Items</th>
                            <th className="py-2 pl-3 text-right font-medium">Net Cost</th>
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
                      Amazon Web Services (AWS) — Free-Tier & Micro-Usage Breakdown
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Dec 9–14, 2026 · Account 704502241911 · {formatInteger(awsSummary.billing_record_count)} billing line items · {formatInteger(awsSummary.service_count)} cloud services
                    </p>
                  </div>
                </div>
                <span className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600 tabular-nums dark:text-amber-300">
                  Net Spend: {formatCurrency(awsSummary.total_effective_cost, awsSummary.billing_currency)}
                </span>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-amber-500/25 bg-amber-500/5 p-4 text-xs">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <p className="leading-relaxed text-amber-800/90 dark:text-amber-100/85">
                  <strong>Why AWS Net Cost Is {formatCurrency(awsSummary.total_effective_cost, 'USD')}:</strong>{' '}
                  These 163 AWS billing lines come from tiny sandbox test calls covered by AWS Free Tier. Before credits, usage came to{' '}
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(awsUsage?.total_effective_cost, 'USD')}
                  </span>{' '}
                  (standard list price:{' '}
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(awsSummary.total_list_cost, 'USD')}
                  </span>
                  ), which was canceled out by{' '}
                  <span className="font-semibold tabular-nums">
                    {formatCurrency(awsCredit?.total_effective_cost, 'USD')}
                  </span>{' '}
                  in promotional credits ({formatInteger(awsCredit?.record_count)} credit rows) and{' '}
                  {formatInteger(awsTax?.record_count)} zero-tax rows.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">
                    Usage Before Credits ({formatInteger(awsUsage?.record_count)} rows)
                  </p>
                  <p className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-100">
                    {formatCurrency(awsUsage?.total_effective_cost, 'USD')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">
                    Credits Applied ({formatInteger(awsCredit?.record_count)} rows)
                  </p>
                  <p className="mt-1 text-lg font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(awsCredit?.total_effective_cost, 'USD')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Standard Sticker Price</p>
                  <p className="mt-1 text-lg font-semibold text-amber-600 dark:text-amber-400">
                    {formatCurrency(awsSummary.total_list_cost, 'USD')}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3.5 text-xs tabular-nums">
                  <p className="text-slate-500 dark:text-slate-400">Final Net AWS Total</p>
                  <p className="mt-1 text-lg font-semibold text-amber-600 dark:text-amber-400">
                    {formatCurrency(awsSummary.total_effective_cost, 'USD')}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
                <div className="xl:col-span-3">
                  <SectionCard
                    title="AWS Usage Before Credits (By Service)"
                    subtitle="Standard sticker-price cost of active AWS services prior to Free Tier credits"
                    insightBadge={
                      topAwsListService
                        ? `Top pre-credit AWS service: ${topAwsListService.service_name} (${formatCurrency(topAwsListService.total_list_cost, 'USD')} list price).`
                        : undefined
                    }
                    plainGuide={{
                      summary:
                        'Shows what AWS services were actually turned on and what they would cost at standard rates without free-tier credits.',
                      takeaway:
                        'Even though the final bill is near zero, this chart reveals which AWS tools the engineering team is testing.',
                      howToRead:
                        'Amounts are exact sub-cent USD values so tiny free-tier charges stay visible instead of rounding to zero.',
                    }}
                  >
                    {awsListByService.length === 0 ? (
                      <EmptyState />
                    ) : (
                      <CategoryBarChart
                        data={awsListByService}
                        nameKey="service_name"
                        valueKey="total_list_cost"
                        valueLabel="Cost Before Credits"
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
                    title="AWS Charge Breakdown"
                    subtitle="Usage charges, free-tier credits, and tax lines from AWS billing"
                    plainGuide={{
                      summary:
                        'Shows the three parts of the AWS bill: raw Usage charges, negative Credit offsets, and Tax rows.',
                      takeaway:
                        'When Usage plus Credit equals roughly zero, the account stayed comfortably within AWS Free Tier.',
                    }}
                  >
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                            <th className="py-2 pr-3 font-medium">Charge Type</th>
                            <th className="px-3 py-2 text-right font-medium">Rows</th>
                            <th className="px-3 py-2 text-right font-medium">After Credits</th>
                            <th className="py-2 pl-3 text-right font-medium">Before Credits</th>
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
