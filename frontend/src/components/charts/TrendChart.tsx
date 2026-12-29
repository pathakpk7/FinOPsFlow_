import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartTooltip } from './ChartTooltip';

export interface TrendSeriesItem {
  key: string;
  label: string;
  color: string;
}

interface TrendChartProps<T extends object> {
  data: T[];
  xKey: keyof T & string;
  series: TrendSeriesItem[];
  variant?: 'area' | 'line';
  height?: number;
  xFormatter?: (value: string) => string;
  yFormatter?: (value: number) => string;
  tooltipFormatter?: (value: number, name: string) => [string, string];
  referenceLine?: { y: number; label: string; color: string };
}

export function TrendChart<T extends object>({
  data,
  xKey,
  series,
  variant = 'area',
  height = 280,
  xFormatter,
  yFormatter,
  tooltipFormatter,
  referenceLine,
}: TrendChartProps<T>) {
  const ChartComponent = variant === 'area' ? AreaChart : LineChart;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ChartComponent data={data} margin={{ top: 10, right: 14, left: 4, bottom: 4 }}>
          <defs>
            {series.map((s) => (
              <linearGradient
                key={s.key}
                id={`grad-${s.key}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="5%" stopColor={s.color} stopOpacity={0.26} />
                <stop offset="95%" stopColor={s.color} stopOpacity={0.01} />
              </linearGradient>
            ))}
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--chart-grid)"
            vertical={false}
          />
          <XAxis
            dataKey={xKey}
            tickFormatter={(val) => (xFormatter ? xFormatter(String(val)) : String(val))}
            tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
            axisLine={{ stroke: 'var(--chart-grid)' }}
            tickLine={false}
            minTickGap={26}
          />
          <YAxis
            domain={[0, (dataMax: number) => (dataMax > 0 ? dataMax * 1.1 : 10)]}
            tickFormatter={(val) => (yFormatter ? yFormatter(Number(val)) : String(val))}
            tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
            axisLine={false}
            tickLine={false}
            width={62}
          />
          <Tooltip
            cursor={{ stroke: '#38bdf8', strokeWidth: 1, strokeDasharray: '3 3' }}
            content={
              <ChartTooltip
                labelFormatter={(lbl) => (xFormatter ? xFormatter(lbl) : lbl)}
                valueFormatter={tooltipFormatter}
              />
            }
          />
          {referenceLine && (
            <ReferenceLine
              y={referenceLine.y}
              stroke={referenceLine.color}
              strokeDasharray="4 4"
              label={{
                value: referenceLine.label,
                fill: referenceLine.color,
                fontSize: 11,
                position: 'insideTopRight',
              }}
            />
          )}
          {series.map((s) =>
            variant === 'area' ? (
              <Area
                key={s.key}
                type="linear"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#grad-${s.key})`}
                activeDot={{ r: 4, strokeWidth: 0 }}
                animationDuration={600}
                animationEasing="ease-out"
              />
            ) : (
              <Line
                key={s.key}
                type="monotone"
                dataKey={s.key}
                name={s.label}
                stroke={s.color}
                strokeWidth={2}
                dot={{ r: 2.5, fill: s.color }}
                activeDot={{ r: 5, strokeWidth: 0 }}
                animationDuration={600}
                animationEasing="ease-out"
              />
            )
          )}
        </ChartComponent>
      </ResponsiveContainer>
    </div>
  );
}
