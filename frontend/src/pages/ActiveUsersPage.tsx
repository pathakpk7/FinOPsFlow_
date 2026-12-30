import { Calendar, TrendingUp, UserCheck, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategoryBarChart } from '../components/charts/CategoryBarChart';
import { CHART_COLORS } from '../components/charts/ChartConfig';
import { TrendChart } from '../components/charts/TrendChart';
import { KpiBentoRow } from '../components/shared/KpiCard';
import { SectionCard } from '../components/shared/SectionCard';
import { EmptyState, ErrorState, LoadingState } from '../components/shared/StateNotice';
import { finopsApi } from '../api/finopsApi';
import { useApiQuery } from '../hooks/useApiQuery';
import type { DateRangeFilter } from '../types/finops';
import { formatDecimal, formatInteger, formatShortDate } from '../utils/formatters';

interface ActiveUsersPageProps {
  dateRange: DateRangeFilter;
  refreshTrigger: number;
}

const BUCKET_COLORS = [CHART_COLORS.indigo, CHART_COLORS.sky, CHART_COLORS.emerald];

export function ActiveUsersPage({ dateRange, refreshTrigger }: ActiveUsersPageProps) {
  const dau = useApiQuery(
    (signal) => finopsApi.getDau(dateRange, signal),
    [dateRange.startDate, dateRange.endDate],
    refreshTrigger
  );

  const records = dau.data?.records ?? [];
  const summary = dau.data?.summary;
  const productMix = dau.data?.product_mix ?? [];
  const rawBuckets = dau.data?.multi_product_counts ?? [];
  const totalUserDays = rawBuckets.reduce((sum, b) => sum + b.user_day_count, 0);

  const multiProductCounts = rawBuckets.map((m, idx) => ({
    ...m,
    label: `${m.product_count} ${m.product_count === 1 ? 'Product' : 'Products'}`,
    share_pct: totalUserDays > 0 ? (m.user_day_count / totalUserDays) * 100 : 0,
    color: BUCKET_COLORS[idx % BUCKET_COLORS.length],
  }));

  const monthlyMap = new Map<string, { sum: number; count: number }>();
  for (const r of records) {
    const month = r.activity_date.slice(0, 7);
    const current = monthlyMap.get(month) ?? { sum: 0, count: 0 };
    current.sum += r.daily_active_users;
    current.count += 1;
    monthlyMap.set(month, current);
  }
  const monthlySummary = Array.from(monthlyMap.entries()).map(([month, agg]) => ({
    month,
    avg_dau: Number((agg.sum / agg.count).toFixed(2)),
    user_days: agg.sum,
  }));

  return (
    <div className="space-y-6">
      {dau.error && <ErrorState message={dau.error} onRetry={dau.refetch} />}

      <KpiBentoRow
        columns={4}
        cards={[
          {
            title: 'Average DAU',
            value: summary ? formatDecimal(summary.average_dau, 2) : '—',
            subtitle: 'Mean daily distinct active users',
            icon: Users,
            accent: 'emerald',
            loading: dau.loading,
          },
          {
            title: 'Total Active User-Days',
            value: summary ? formatInteger(summary.total_active_user_days) : '—',
            subtitle: 'Cumulative daily active user sessions',
            icon: UserCheck,
            accent: 'sky',
            loading: dau.loading,
          },
          {
            title: 'Peak / Minimum DAU',
            value: summary
              ? `${formatInteger(summary.max_dau)} / ${formatInteger(summary.min_dau)}`
              : '—',
            subtitle: 'Daily high and low in window',
            icon: TrendingUp,
            accent: 'amber',
            loading: dau.loading,
          },
          {
            title: 'Tracked Days',
            value: summary ? formatInteger(summary.total_days) : '—',
            subtitle: dau.data?.date_bounds.min_date
              ? `Dataset: ${dau.data.date_bounds.min_date} to ${dau.data.date_bounds.max_date}`
              : undefined,
            icon: Calendar,
            accent: 'indigo',
            loading: dau.loading,
          },
        ]}
      />

      {dau.loading ? (
        <LoadingState label="Loading application DAU telemetry..." />
      ) : records.length === 0 ? (
        <EmptyState
          title="No DAU records in selected range"
          description={
            dau.data?.date_bounds.min_date
              ? `Application usage DAU covers ${dau.data.date_bounds.min_date} to ${dau.data.date_bounds.max_date}.`
              : undefined
          }
        />
      ) : (
        <>
          <SectionCard
            title="Daily Active Users Over Time"
            subtitle="Distinct active users per day across application usage telemetry"
          >
            <TrendChart
              data={records}
              xKey="activity_date"
              series={[
                {
                  key: 'daily_active_users',
                  label: 'Daily Active Users',
                  color: CHART_COLORS.emerald,
                },
              ]}
              height={320}
              xFormatter={formatShortDate}
              yFormatter={(val) => formatInteger(val)}
              tooltipFormatter={(val, name) => [formatInteger(val), name]}
            />
          </SectionCard>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <SectionCard
                title="Monthly Average DAU"
                subtitle="Mean daily active users grouped by calendar month"
              >
                <CategoryBarChart
                  data={monthlySummary}
                  nameKey="month"
                  valueKey="avg_dau"
                  valueLabel="Avg Daily Active Users"
                  height={370}
                  barColor={CHART_COLORS.sky}
                  axisFormatter={(val) => formatInteger(val)}
                  valueFormatter={(val) => formatDecimal(val, 2)}
                />
              </SectionCard>
            </div>

            <SectionCard
              title="Multi-Product Adoption Depth"
              subtitle="Distinct products accessed per user per day with user & combo details"
            >
              {multiProductCounts.length === 0 ? (
                <EmptyState />
              ) : (
                <div className="space-y-4">
                  <div style={{ width: '100%', height: 175 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={multiProductCounts}
                        margin={{ top: 8, right: 10, left: 0, bottom: 2 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="var(--chart-grid)"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="label"
                          interval={0}
                          tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
                          axisLine={{ stroke: 'var(--chart-grid)' }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[
                            0,
                            (dataMax: number) => (dataMax > 0 ? dataMax * 1.12 : 100),
                          ]}
                          tickFormatter={(val) => formatInteger(Number(val))}
                          tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
                          axisLine={false}
                          tickLine={false}
                          width={54}
                        />
                        <Tooltip
                          cursor={{ fill: 'var(--chart-cursor)' }}
                          content={({ active, payload }) => {
                            if (!active || !payload || payload.length === 0) return null;
                            const item = payload[0]
                              .payload as (typeof multiProductCounts)[number];
                            return (
                              <div className="min-w-[205px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-3.5 py-2.5 text-xs shadow-xl">
                                <p className="mb-1.5 border-b border-[var(--border-subtle)] pb-1 font-semibold text-slate-900 dark:text-slate-100">
                                  {item.label} / Day
                                </p>
                                <div className="space-y-1 tabular-nums">
                                  <div className="flex justify-between gap-4">
                                    <span className="text-slate-500 dark:text-slate-400">
                                      User-Days
                                    </span>
                                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                                      {formatInteger(item.user_day_count)} ({item.share_pct.toFixed(2)}%)
                                    </span>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-slate-500 dark:text-slate-400">
                                      Distinct Users
                                    </span>
                                    <span className="font-medium text-slate-800 dark:text-slate-200">
                                      {formatInteger(item.distinct_users)}
                                    </span>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-slate-500 dark:text-slate-400">
                                      Active Days
                                    </span>
                                    <span className="font-medium text-slate-800 dark:text-slate-200">
                                      {formatInteger(item.active_days)}
                                    </span>
                                  </div>
                                  {item.top_combination && (
                                    <div className="flex justify-between gap-4 border-t border-[var(--border-subtle)] pt-1">
                                      <span className="text-slate-500 dark:text-slate-400">
                                        Top Mix
                                      </span>
                                      <span className="font-medium text-sky-600 dark:text-sky-400">
                                        {item.top_combination}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            );
                          }}
                        />
                        <Bar
                          dataKey="user_day_count"
                          maxBarSize={38}
                          background={{ fill: 'var(--chart-track)' }}
                          radius={[6, 6, 0, 0]}
                          isAnimationActive
                          animationDuration={550}
                          animationEasing="ease-out"
                        >
                          {multiProductCounts.map((entry, idx) => (
                            <Cell key={`bucket-${idx}`} fill={entry.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
                    {multiProductCounts.map((bucket) => (
                      <div
                        key={bucket.product_count}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 py-2 text-xs tabular-nums"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: bucket.color }}
                            />
                            {bucket.label} / Day
                          </span>
                          <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {formatInteger(bucket.user_day_count)}{' '}
                            <span className="font-normal text-slate-500 dark:text-slate-400">
                              ({bucket.share_pct.toFixed(2)}%)
                            </span>
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>
                            {formatInteger(bucket.distinct_users)} users ·{' '}
                            {formatInteger(bucket.active_days)} days
                          </span>
                          {bucket.top_combination && (
                            <span className="rounded bg-slate-200/70 px-1.5 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              Top: {bucket.top_combination} ({formatInteger(bucket.top_combination_count)})
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </SectionCard>
          </div>

          <SectionCard
            title="Product & Surface Usage Mix"
            subtitle="User-day distribution across Desktop, Mobile, Web, API, and multi-surface sessions"
          >
            {productMix.length === 0 ? (
              <EmptyState />
            ) : (
              <CategoryBarChart
                data={productMix}
                nameKey="products_used"
                valueKey="user_day_count"
                valueLabel="User-Days"
                layout="vertical"
                height={340}
                barColor={CHART_COLORS.emerald}
                axisFormatter={(val) => formatInteger(val)}
                valueFormatter={(val) => formatInteger(val)}
              />
            )}
          </SectionCard>
        </>
      )}
    </div>
  );
}
