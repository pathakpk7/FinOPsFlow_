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
import { CHART_COLORS, getProviderColor } from './ChartConfig';
import { ChartTooltip } from './ChartTooltip';

interface CategoryBarChartProps<T extends object> {
  data: T[];
  nameKey: keyof T & string;
  tooltipNameKey?: keyof T & string;
  valueKey: keyof T & string;
  valueLabel: string;
  layout?: 'horizontal' | 'vertical';
  height?: number;
  barColor?: string;
  colorByProvider?: boolean;
  axisFormatter?: (value: number) => string;
  valueFormatter?: (value: number) => string;
}

export function CategoryBarChart<T extends object>({
  data,
  nameKey,
  tooltipNameKey,
  valueKey,
  valueLabel,
  layout = 'horizontal',
  height = 290,
  barColor = CHART_COLORS.sky,
  colorByProvider = false,
  axisFormatter,
  valueFormatter,
}: CategoryBarChartProps<T>) {
  const isVertical = layout === 'vertical';
  const formatAxis = axisFormatter ?? valueFormatter;

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout={isVertical ? 'vertical' : 'horizontal'}
          margin={{
            top: 8,
            right: 20,
            left: isVertical ? 8 : 4,
            bottom: 4,
          }}
        >
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="var(--chart-grid)"
            horizontal={!isVertical}
            vertical={isVertical}
          />
          <XAxis
            type={isVertical ? 'number' : 'category'}
            dataKey={isVertical ? undefined : nameKey}
            domain={
              isVertical
                ? [0, (dataMax: number) => (dataMax > 0 ? dataMax * 1.12 : 100)]
                : undefined
            }
            interval={isVertical ? undefined : 0}
            tickFormatter={(val) => {
              if (isVertical) {
                return formatAxis ? formatAxis(Number(val)) : String(val);
              }
              return String(val);
            }}
            tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
            axisLine={isVertical ? false : { stroke: 'var(--chart-grid)' }}
            tickLine={false}
          />
          <YAxis
            type={isVertical ? 'category' : 'number'}
            dataKey={isVertical ? nameKey : undefined}
            domain={
              isVertical
                ? undefined
                : [0, (dataMax: number) => (dataMax > 0 ? dataMax * 1.12 : 100)]
            }
            width={isVertical ? 175 : 62}
            interval={isVertical ? 0 : undefined}
            tickFormatter={(val) => {
              if (isVertical) {
                const text = String(val);
                return text.length > 24 ? `${text.slice(0, 22)}…` : text;
              }
              return formatAxis ? formatAxis(Number(val)) : String(val);
            }}
            tick={{ fontSize: 11, fill: 'var(--chart-tick)' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'var(--chart-cursor)' }}
            content={
              <ChartTooltip
                labelFormatter={(lbl, payload) => {
                  if (tooltipNameKey && payload && payload[tooltipNameKey]) {
                    return String(payload[tooltipNameKey]);
                  }
                  return lbl;
                }}
                valueFormatter={(val) => [
                  valueFormatter ? valueFormatter(val) : val.toLocaleString(),
                  valueLabel,
                ]}
              />
            }
          />
          <Bar
            dataKey={valueKey}
            name={valueLabel}
            fill={barColor}
            maxBarSize={isVertical ? 20 : 44}
            background={{ fill: 'var(--chart-track)' }}
            radius={isVertical ? [0, 6, 6, 0] : [6, 6, 0, 0]}
            isAnimationActive
            animationDuration={550}
            animationEasing="ease-out"
          >
            {colorByProvider &&
              data.map((row, idx) => {
                const label = String(
                  (row as Record<string, unknown>)[nameKey] ?? ''
                );
                return (
                  <Cell
                    key={`cell-${idx}`}
                    fill={getProviderColor(label, idx)}
                  />
                );
              })}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
