import type { LucideIcon } from 'lucide-react';
import type { MagicBentoItem } from '../ui/MagicBento';
import { BentoGrid } from './BentoGrid';

export interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  badge?: string;
  icon: LucideIcon;
  accent?: 'sky' | 'emerald' | 'amber' | 'indigo' | 'slate';
  loading?: boolean;
}

const ACCENT_CLASSES: Record<NonNullable<KpiCardProps['accent']>, string> = {
  sky: 'bg-sky-500/10 text-sky-600 border-sky-500/20 dark:text-sky-400',
  emerald: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/20 dark:text-emerald-400',
  amber: 'bg-amber-500/10 text-amber-600 border-amber-500/20 dark:text-amber-400',
  indigo: 'bg-indigo-500/10 text-indigo-600 border-indigo-500/20 dark:text-indigo-400',
  slate: 'bg-slate-500/10 text-slate-600 border-slate-500/20 dark:text-slate-300',
};

export function KpiCardContent({
  title,
  value,
  subtitle,
  badge,
  icon: Icon,
  accent = 'sky',
  loading = false,
}: KpiCardProps) {
  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {title}
          </p>
          {loading ? (
            <div className="mt-3 h-7 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
          ) : (
            <p className="mt-2 truncate text-2xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-50">
              {value}
            </p>
          )}
        </div>
        <div className={`shrink-0 rounded-lg border p-2.5 ${ACCENT_CLASSES[accent]}`}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      {(subtitle || badge) && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
          {subtitle ? (
            <span className="text-slate-500 dark:text-slate-400">{subtitle}</span>
          ) : (
            <span />
          )}
          {badge && (
            <span className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
              {badge}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function KpiCard(props: KpiCardProps) {
  return (
    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-sky-500/30">
      <KpiCardContent {...props} />
    </div>
  );
}

/**
 * Renders an entire KPI row inside MagicBento so cards share spotlight,
 * synchronized border glow, spring entrance, and click light waves.
 */
export function KpiBentoRow({
  cards,
  columns,
}: {
  cards: Array<KpiCardProps & { id?: string }>;
  columns?: number;
}) {
  const items: MagicBentoItem[] = cards.map((card, idx) => ({
    id: card.id ?? `${card.title}-${idx}`,
    content: <KpiCardContent {...card} />,
  }));

  return (
    <BentoGrid
      items={items}
      columns={columns ?? cards.length}
      rowHeight={136}
      autoHeight
      gap={16}
      radius={14}
      enableStars={false}
    />
  );
}
