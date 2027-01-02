import { useState } from 'react';
import { Building2, Database, DollarSign, Server } from 'lucide-react';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
import { KpiBentoRow } from '../components/shared/KpiCard';
import { SectionCard } from '../components/shared/SectionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/shared/StateNotice';
import { finopsApi } from '../api/finopsApi';
import { useApiQuery } from '../hooks/useApiQuery';
import {
  formatAccountShortLabel,
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
} from '../utils/formatters';

interface AccountsPageProps {
  refreshTrigger: number;
}

export function AccountsPage({ refreshTrigger }: AccountsPageProps) {
  const [providerFilter, setProviderFilter] = useState('');

  const accounts = useApiQuery(
    (signal) => finopsApi.getAccounts(providerFilter || undefined, signal),
    [providerFilter],
    refreshTrigger
  );

  const records = accounts.data?.records ?? [];
  const currency = records[0]?.billing_currency ?? null;
  const totalEffective = records.reduce((s, r) => s + (r.total_effective_cost ?? 0), 0);
  const totalResources = records.reduce((s, r) => s + r.resource_count, 0);
  const totalRecords = records.reduce((s, r) => s + r.billing_record_count, 0);

  const chartData = records.slice(0, 10).map((r) => ({
    ...r,
    short_account: formatAccountShortLabel(r.source_provider, r.sub_account_id),
    full_account_label: `${r.source_provider} · Account ${r.billing_account_id} · ${r.sub_account_id}`,
  }));

  const topAccount = records[0];

  return (
    <div className="space-y-6">
      {accounts.error && (
        <ErrorState message={accounts.error} onRetry={accounts.refetch} />
      )}

      <KpiBentoRow
        columns={4}
        cards={[
          {
            title: 'Cloud Accounts Tracked',
            value: accounts.loading ? '—' : formatInteger(records.length),
            subtitle: 'Active AWS accounts & Azure subscriptions',
            plainSummary:
              'Number of separate cloud billing accounts and department subscriptions monitored across your organization.',
            icon: Building2,
            accent: 'sky',
            loading: accounts.loading,
          },
          {
            title: 'Total Account Spend',
            value: accounts.loading
              ? '—'
              : formatCurrency(totalEffective, currency),
            badge: currency ?? 'Unspecified',
            plainSummary:
              'Combined net cloud bill across all filtered accounts and subscriptions after credits and discounts.',
            icon: DollarSign,
            accent: 'emerald',
            loading: accounts.loading,
          },
          {
            title: 'Cloud Resources',
            value: accounts.loading ? '—' : formatInteger(totalResources),
            subtitle: 'Individual servers, disks & endpoints',
            plainSummary:
              'Total count of distinct servers, databases, storage buckets, and endpoints running inside these accounts.',
            icon: Server,
            accent: 'amber',
            loading: accounts.loading,
          },
          {
            title: 'Bill Line Items',
            value: accounts.loading ? '—' : formatInteger(totalRecords),
            subtitle: 'Individual charge entries matched',
            plainSummary:
              'Total billing entries tied back to an identifiable billing account and sub-account.',
            icon: Database,
            accent: 'indigo',
            loading: accounts.loading,
          },
        ]}
      />

      <SectionCard
        title="Spend by Cloud Account & Subscription"
        subtitle="Compare how much each AWS account or Azure subscription spent"
        insightBadge={
          topAccount
            ? `Highest-spend account: ${formatAccountShortLabel(topAccount.source_provider, topAccount.sub_account_id)} at ${formatCurrency(topAccount.total_effective_cost, topAccount.billing_currency)}.`
            : undefined
        }
        plainGuide={{
          summary:
            'Ranks your cloud accounts and team subscriptions from highest spend to lowest spend.',
          takeaway:
            'Helps budget owners see which account or department generates the largest share of the cloud bill.',
          howToRead:
            'Use the provider dropdown on the top right to isolate AWS or Azure accounts. Hover over a bar to see the full account ID.',
        }}
        action={
          <select
            aria-label="Filter accounts by provider"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-1.5 text-xs text-slate-900 outline-none focus:border-sky-500 dark:text-slate-100"
          >
            <option value="">All Providers</option>
            <option value="AWS">AWS</option>
            <option value="Azure">Azure</option>
          </select>
        }
      >
        {accounts.loading ? (
          <LoadingState label="Loading account spending..." />
        ) : records.length === 0 ? (
          <EmptyState />
        ) : (
          <CategoryBarChart
            data={chartData}
            nameKey="short_account"
            tooltipNameKey="full_account_label"
            valueKey="total_effective_cost"
            valueLabel="Net Spend"
            layout="vertical"
            height={340}
            barColor={CHART_COLORS.indigo}
            axisFormatter={(val) => formatCompactCurrency(val, currency)}
            valueFormatter={(val) => formatCurrency(val, currency)}
          />
        )}
      </SectionCard>

      {!accounts.loading && records.length > 0 && (
        <SectionCard
          title="Account-by-Account Breakdown"
          subtitle="Net cost, invoice cost, tool count, and resource inventory per account"
          plainGuide={{
            summary:
              'Provides the exact billing figures for each cloud billing account and sub-account so teams can reconcile invoices.',
            takeaway:
              'Even zero-spend accounts remain listed here so you can verify free-tier usage and active resource counts.',
          }}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium">Provider</th>
                  <th className="px-4 py-2.5 font-medium">Billing Account ID</th>
                  <th className="px-4 py-2.5 font-medium">Subscription / Sub-Account</th>
                  <th className="px-4 py-2.5 text-right font-medium">Effective Cost</th>
                  <th className="px-4 py-2.5 text-right font-medium">Billed Cost</th>
                  <th className="px-4 py-2.5 text-right font-medium">Services</th>
                  <th className="px-4 py-2.5 text-right font-medium">Resources</th>
                  <th className="py-2.5 pl-4 text-right font-medium">Records</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                {records.map((row, idx) => (
                  <tr
                    key={`${row.source_provider}-${row.billing_account_id}-${row.sub_account_id}-${idx}`}
                    className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-slate-100">
                      {row.source_provider}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {row.billing_account_id}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-700 dark:text-slate-200">
                      {row.sub_account_id}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold text-sky-600 dark:text-sky-400">
                      {formatCurrency(row.total_effective_cost, row.billing_currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {formatCurrency(row.total_billed_cost, row.billing_currency)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {formatInteger(row.service_count)}
                    </td>
                    <td className="px-4 py-2.5 text-right text-slate-600 dark:text-slate-300">
                      {formatInteger(row.resource_count)}
                    </td>
                    <td className="py-2.5 pl-4 text-right text-slate-600 dark:text-slate-300">
                      {formatInteger(row.billing_record_count)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}
    </div>
  );
}
