import { useState } from 'react';
import { HelpCircle, RotateCcw, type LucideIcon } from 'lucide-react';
import type { MagicBentoItem } from '../ui/MagicBento';
import { BentoGrid } from './BentoGrid';

export interface KpiCardProps {
  title: string;
  value: string;
  subtitle?: string;
  badge?: string;
  plainSummary?: string;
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
  plainSummary,
  icon: Icon,
  accent = 'sky',
  loading = false,
}: KpiCardProps) {
  const [flipped, setFlipped] = useState(false);

  return (
    <div className="flip-scene">
      <div className="flip-card" data-flipped={flipped ? 'true' : 'false'}>
        {/* Front Face */}
        <div
          className={`flip-face flex h-full flex-col justify-between ${
            flipped ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
          aria-hidden={flipped}
        >
          <div className="space-y-2">
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 flex-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {title}
              </p>
              <div className="flex shrink-0 items-center gap-1.5">
                {plainSummary && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setFlipped(true);
                    }}
                    aria-label={`Explain ${title}`}
                    title="Flip for plain-English explanation"
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-1 text-slate-400 transition hover:border-sky-500/40 hover:text-sky-500"
                  >
                    <HelpCircle className="h-3.5 w-3.5" />
                  </button>
                )}
                <div className={`rounded-lg border p-1.5 ${ACCENT_CLASSES[accent]}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
            </div>

            {loading ? (
              <div className="h-7 w-28 animate-pulse rounded-md bg-slate-200 dark:bg-slate-800" />
            ) : (
              <p className="text-xl font-semibold tracking-tight text-slate-900 tabular-nums sm:text-[22px] dark:text-slate-50">
                {value}
              </p>
            )}
          </div>

          {(subtitle || badge) && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-subtle)] pt-2.5 text-xs">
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

        {/* Back Face: Concise Plain-English Explanation */}
        {plainSummary && (
          <div
            className={`flip-face flip-face--back flex h-full flex-col justify-between rounded-lg bg-[var(--bg-inset)] p-3 ${
              flipped ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
            aria-hidden={!flipped}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-400">
                {title}
              </p>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setFlipped(false);
                }}
                aria-label={`Return to ${title} metric`}
                className="inline-flex items-center gap-1 rounded-md border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[11px] font-medium text-sky-600 transition hover:bg-sky-500/20 dark:text-sky-300"
              >
                <RotateCcw className="h-3 w-3" />
                Flip
              </button>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
              {plainSummary}
            </p>
          </div>
        )}
      </div>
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
      rowHeight={142}
      autoHeight
      gap={16}
      radius={14}
      enableStars={false}
    />
  );
}
