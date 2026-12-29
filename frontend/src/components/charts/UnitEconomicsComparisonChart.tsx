import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CpauRecord } from '../../types/finops';
import {
  formatFullDate,
  formatInteger,
  formatShortDate,
  formatUnspecifiedCost,
} from '../../utils/formatters';
import { CHART_COLORS } from './ChartConfig';
import { ChartTooltip } from './ChartTooltip';

interface UnitEconomicsComparisonChartProps {
  data: CpauRecord[];
  height?: number;
}

export function UnitEconomicsComparisonChart({
  data,
  height = 300,
}: UnitEconomicsComparisonChartProps) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--chart-grid)"
            vertical={false}
          />
          <XAxis
            dataKey="usage_date"
            tickFormatter={(val) => formatShortDate(String(val))}
            tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
            axisLine={{ stroke: 'var(--chart-grid)' }}
            tickLine={false}
          />
          <YAxis
            yAxisId="cost"
            tickFormatter={(val) => formatUnspecifiedCost(Number(val), 0)}
            tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
            axisLine={false}
            tickLine={false}
            width={56}
          />
          <YAxis
            yAxisId="dau"
            orientation="right"
            tickFormatter={(val) => formatInteger(Number(val))}
            tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
            axisLine={false}
            tickLine={false}
            width={44}
          />
          <Tooltip
            cursor={{ fill: 'var(--chart-cursor)' }}
            content={
              <ChartTooltip
                labelFormatter={(lbl) => formatFullDate(lbl)}
                valueFormatter={(val, name) => {
                  if (name.includes('DAU')) {
                    return [formatInteger(val), name];
                  }
                  return [`${formatUnspecifiedCost(val)} (unspecified unit)`, name];
                }}
              />
            }
          />
          <Legend wrapperStyle={{ fontSize: '12px', color: 'var(--chart-tick)' }} />
          <Bar
            yAxisId="cost"
            dataKey="total_cost"
            name="Shared Billing Cost"
            fill={CHART_COLORS.sky}
            fillOpacity={0.85}
            barSize={16}
            radius={[5, 5, 0, 0]}
            animationDuration={550}
            animationEasing="ease-out"
          />
          <Line
            yAxisId="dau"
            type="monotone"
            dataKey="daily_active_users"
            name="Daily Active Users (DAU)"
            stroke={CHART_COLORS.emerald}
            strokeWidth={2.2}
            dot={{ r: 3, fill: CHART_COLORS.emerald }}
            activeDot={{ r: 5, strokeWidth: 0 }}
            animationDuration={650}
            animationEasing="ease-out"
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
