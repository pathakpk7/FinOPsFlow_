import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatCompactCurrency, formatInteger } from '../../utils/formatters';
import { getProviderColor } from './ChartConfig';
import { ChartTooltip } from './ChartTooltip';

export interface ProviderPieDatum {
  name: string;
  value: number;
  exactValue?: number;
  records?: number;
}

interface ProviderSharePieProps {
  data: ProviderPieDatum[];
  currency: string | null;
  height?: number;
  valueFormatter?: (value: number) => string;
}

export function ProviderSharePie({
  data,
  currency,
  height = 220,
  valueFormatter,
}: ProviderSharePieProps) {
  const total = data.reduce((sum, item) => sum + Math.max(0, item.value), 0);
  const chartData = data.map((item, idx) => ({
    ...item,
    color: getProviderColor(item.name, idx),
    share: total > 0 ? (Math.max(0, item.value) / total) * 100 : 0,
  }));
  const positiveSlices = chartData.filter((d) => d.value > 0);

  return (
    <div className="flex flex-col gap-4">
      <div className="relative" style={{ width: '100%', height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={positiveSlices}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={62}
              outerRadius={88}
              paddingAngle={positiveSlices.length > 1 ? 3 : 0}
              stroke="var(--bg-card)"
              strokeWidth={positiveSlices.length > 1 ? 3 : 0}
              animationDuration={650}
              animationEasing="ease-out"
            >
              {positiveSlices.map((entry, idx) => (
                <Cell key={`pie-${idx}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              content={
                <ChartTooltip
                  valueFormatter={(val, name) => {
                    const pct = total > 0 ? ((val / total) * 100).toFixed(1) : '0.0';
                    const formatted = valueFormatter
                      ? valueFormatter(val)
                      : val.toLocaleString();
                    return [`${formatted} (${pct}%)`, name];
                  }}
                />
              }
            />
          </PieChart>
        </ResponsiveContainer>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Total Spend
          </span>
          <span className="mt-0.5 text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-50">
            {formatCompactCurrency(total, currency)}
          </span>
        </div>
      </div>

      <div className="space-y-2 border-t border-[var(--border-subtle)] pt-3">
        {chartData.map((entry) => (
          <div
            key={entry.name}
            className="flex items-center justify-between gap-3 rounded-lg bg-[var(--bg-inset)] px-3 py-2 text-xs"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-800 dark:text-slate-100">
                  {entry.name}
                </p>
                {entry.records !== undefined && (
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatInteger(entry.records)} billing records
                  </p>
                )}
              </div>
            </div>
            <div className="shrink-0 text-right tabular-nums">
              <p className="font-semibold text-slate-900 dark:text-slate-100">
                {valueFormatter
                  ? valueFormatter(entry.exactValue ?? entry.value)
                  : (entry.exactValue ?? entry.value).toLocaleString()}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {entry.share.toFixed(1)}%
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
