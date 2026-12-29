interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
  payload?: Record<string, unknown>;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string | number;
  labelFormatter?: (label: string, payload?: Record<string, unknown>) => string;
  valueFormatter?: (value: number, name: string) => [string, string];
}

export function ChartTooltip({
  active,
  payload,
  label,
  labelFormatter,
  valueFormatter,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const firstPayload = payload[0]?.payload;
  const rawLabel = label !== undefined && label !== null ? String(label) : '';
  const displayLabel = labelFormatter
    ? labelFormatter(rawLabel, firstPayload)
    : rawLabel;

  return (
    <div className="min-w-[180px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-chrome)] px-3.5 py-2.5 text-xs shadow-xl">
      {displayLabel && (
        <p className="mb-1.5 border-b border-[var(--border-subtle)] pb-1.5 font-semibold text-slate-800 dark:text-slate-100">
          {displayLabel}
        </p>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const numeric = Number(entry.value ?? 0);
          const rawName = String(entry.name ?? '');
          const [formattedVal, formattedName] = valueFormatter
            ? valueFormatter(numeric, rawName)
            : [numeric.toLocaleString('en-US'), rawName];
          return (
            <div key={idx} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: entry.color || '#38bdf8' }}
                />
                {formattedName}
              </span>
              <span className="font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {formattedVal}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
