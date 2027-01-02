import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
import { SectionCard } from '../components/shared/SectionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/shared/StateNotice';
import { finopsApi } from '../api/finopsApi';
import { useApiQuery } from '../hooks/useApiQuery';
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
} from '../utils/formatters';

interface ServicesPageProps {
  refreshTrigger: number;
}

export function ServicesPage({ refreshTrigger }: ServicesPageProps) {
  const [selectedProvider, setSelectedProvider] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const services = useApiQuery(
    (signal) =>
      finopsApi.getServices(
        {
          provider: selectedProvider || undefined,
          category: selectedCategory || undefined,
        },
        signal
      ),
    [selectedProvider, selectedCategory],
    refreshTrigger
  );

  const records = services.data?.records ?? [];
  const filteredRecords = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        r.service_name.toLowerCase().includes(q) ||
        r.service_category.toLowerCase().includes(q) ||
        r.source_provider.toLowerCase().includes(q)
    );
  }, [records, searchTerm]);

  const currency = filteredRecords[0]?.billing_currency ?? null;

  const categoryRollup = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of filteredRecords) {
      const key = row.service_category || 'Uncategorized';
      map.set(key, (map.get(key) ?? 0) + (row.total_effective_cost ?? 0));
    }
    return Array.from(map.entries())
      .map(([service_category, total_effective_cost]) => ({
        service_category,
        total_effective_cost,
      }))
      .sort((a, b) => b.total_effective_cost - a.total_effective_cost)
      .slice(0, 10);
  }, [filteredRecords]);

  const topServices = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of filteredRecords) {
      const cost = row.total_effective_cost ?? 0;
      if (cost <= 0) continue;
      map.set(row.service_name, (map.get(row.service_name) ?? 0) + cost);
    }
    return Array.from(map.entries())
      .map(([service_name, total_effective_cost]) => ({
        service_name,
        total_effective_cost,
      }))
      .sort((a, b) => b.total_effective_cost - a.total_effective_cost)
      .slice(0, 10);
  }, [filteredRecords]);

  const topCategory = categoryRollup[0];
  const topService = topServices[0];

  return (
    <div className="space-y-6">
      {services.error && (
        <ErrorState message={services.error} onRetry={services.refetch} />
      )}

      <SectionCard
        title="Search & Filter Cloud Tools"
        subtitle="Narrow the list by cloud provider, service type, or tool name"
        plainGuide={{
          summary:
            'Filter down all cloud tools in your billing data by typing a name or choosing a provider and product category.',
          takeaway:
            'Changing any filter updates both charts and the complete list below right away.',
        }}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search service name or category..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] py-2 pr-3 pl-9 text-xs text-slate-900 outline-none focus:border-sky-500 dark:text-slate-100"
            />
          </div>

          <select
            aria-label="Filter by provider"
            value={selectedProvider}
            onChange={(e) => setSelectedProvider(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:text-slate-100"
          >
            <option value="">All Providers</option>
            {(services.data?.filters.providers ?? []).map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by service category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs text-slate-900 outline-none focus:border-sky-500 dark:text-slate-100"
          >
            <option value="">All Service Categories</option>
            {(services.data?.filters.categories ?? []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </SectionCard>

      {services.loading ? (
        <LoadingState label="Loading service cost breakdown..." />
      ) : filteredRecords.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionCard
              title="Spending by Product Category"
              subtitle="Cloud services grouped into high-level buckets (Compute, Storage, Databases, Networking)"
              insightBadge={
                topCategory
                  ? `Largest spending bucket: ${topCategory.service_category} (${formatCurrency(topCategory.total_effective_cost, currency)}).`
                  : undefined
              }
              plainGuide={{
                summary:
                  'Groups dozens of individual cloud tools into plain business buckets like Compute, Storage, and Databases.',
                takeaway:
                  'Shows which type of infrastructure drives the biggest portion of your cloud budget.',
                howToRead:
                  'Bars run from biggest bucket at the top to smallest at the bottom. Hover over any bar for the exact dollar amount.',
              }}
            >
              <CategoryBarChart
                data={categoryRollup}
                nameKey="service_category"
                valueKey="total_effective_cost"
                valueLabel="Net Spend"
                layout="vertical"
                height={340}
                barColor={CHART_COLORS.indigo}
                axisFormatter={(val) => formatCompactCurrency(val, currency)}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />
            </SectionCard>

            <SectionCard
              title="Top 10 Individual Cloud Services"
              subtitle="Specific cloud products costing the most money"
              insightBadge={
                topService
                  ? `#1 costliest service: ${topService.service_name} (${formatCurrency(topService.total_effective_cost, currency)}).`
                  : undefined
              }
              plainGuide={{
                summary:
                  'Ranks the single most expensive cloud products (for example Virtual Machines or Managed Databases) across the filtered view.',
                takeaway:
                  'A great starting point for cost reviews: optimizing just the top 3 services usually yields the biggest savings.',
                howToRead:
                  'Longer bars mean higher net cost after discounts.',
              }}
            >
              <CategoryBarChart
                data={topServices}
                nameKey="service_name"
                valueKey="total_effective_cost"
                valueLabel="Net Spend"
                layout="vertical"
                height={340}
                barColor={CHART_COLORS.sky}
                axisFormatter={(val) => formatCompactCurrency(val, currency)}
                valueFormatter={(val) => formatCurrency(val, currency)}
              />
            </SectionCard>
          </div>

          <SectionCard
            title={`All Cloud Services (${filteredRecords.length} shown)`}
            subtitle="Complete item-by-item cost list — net spend, invoice total, billing lines, and tracked resources"
            plainGuide={{
              summary:
                'A full ledger of every cloud tool matching your filters, showing both net effective cost and raw invoice cost.',
              takeaway:
                'Scroll up and down inside the table to inspect smaller services without widening the page.',
              howToRead:
                '"Effective" is net cost after discounts; "Billed" is the invoiced charge; "Rows" are billing entries; "Res." counts distinct cloud resources.',
            }}
          >
            <div className="max-h-[460px] overflow-y-auto overflow-x-hidden pr-4">
              <table className="w-full table-fixed text-left text-xs">
                <thead className="sticky top-0 z-10 bg-[var(--bg-card)]">
                  <tr className="border-b border-[var(--border-subtle)] text-slate-500 dark:text-slate-400">
                    <th className="w-[10%] py-2 pr-2 font-medium">Provider</th>
                    <th className="w-[18%] px-2 py-2 font-medium">Category</th>
                    <th className="w-[26%] px-2 py-2 font-medium">Service</th>
                    <th className="w-[15%] px-2 py-2 text-right font-medium">Effective</th>
                    <th className="w-[15%] px-2 py-2 text-right font-medium">Billed</th>
                    <th className="w-[8%] px-2 py-2 text-right font-medium">Rows</th>
                    <th className="w-[8%] py-2 pl-2 text-right font-medium">Res.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] tabular-nums">
                  {filteredRecords.map((row, idx) => (
                    <tr
                      key={`${row.source_provider}-${row.service_category}-${row.service_name}-${idx}`}
                      className="hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                    >
                      <td className="truncate py-2 pr-2 font-medium text-slate-900 dark:text-slate-100">
                        {row.source_provider}
                      </td>
                      <td
                        className="truncate px-2 py-2 text-slate-600 dark:text-slate-300"
                        title={row.service_category}
                      >
                        {row.service_category}
                      </td>
                      <td
                        className="truncate px-2 py-2 font-medium text-slate-800 dark:text-slate-200"
                        title={row.service_name}
                      >
                        {row.service_name}
                      </td>
                      <td className="truncate px-2 py-2 text-right font-semibold text-sky-600 dark:text-sky-400">
                        {formatCurrency(row.total_effective_cost, row.billing_currency)}
                      </td>
                      <td className="truncate px-2 py-2 text-right text-slate-600 dark:text-slate-300">
                        {formatCurrency(row.total_billed_cost, row.billing_currency)}
                      </td>
                      <td className="truncate px-2 py-2 text-right text-slate-600 dark:text-slate-300">
                        {formatInteger(row.billing_record_count)}
                      </td>
                      <td className="truncate py-2 pl-2 text-right text-slate-600 dark:text-slate-300">
                        {formatInteger(row.resource_count)}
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
