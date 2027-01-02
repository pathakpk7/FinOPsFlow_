import { useState, type ReactNode } from 'react';
import { HelpCircle, RotateCcw } from 'lucide-react';
import { BentoGrid } from './BentoGrid';

export interface PlainGuide {
  summary: string;
  takeaway: string;
  howToRead?: string;
}

interface SectionCardProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  plainGuide?: PlainGuide;
  insightBadge?: string;
  children: ReactNode;
}

export function SectionCard({
  title,
  subtitle,
  action,
  plainGuide,
  insightBadge,
  children,
}: SectionCardProps) {
  const [flipped, setFlipped] = useState(false);

  return (
    <BentoGrid
      columns={1}
      rowHeight={120}
      autoHeight
      gap={0}
      radius={14}
      intro={false}
      items={[
        {
          id: title || 'section',
          content: (
            <div className="flip-scene">
              <div className="flip-card" data-flipped={flipped ? 'true' : 'false'}>
                {/* Front Face: Live Chart / Table */}
                <section
                  className={`flip-face flex h-full flex-col ${
                    flipped ? 'pointer-events-none' : 'pointer-events-auto'
                  }`}
                  aria-hidden={flipped}
                >
                  {(title || subtitle || action || plainGuide || insightBadge) && (
                    <div className="mb-3 flex flex-wrap items-start justify-between gap-2.5">
                      <div className="min-w-0 flex-1">
                        {title && (
                          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                            {title}
                          </h2>
                        )}
                        {subtitle && (
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                            {subtitle}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {action}
                        {plainGuide && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setFlipped(true);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:border-sky-500/40 hover:text-sky-500 dark:text-slate-300 dark:hover:text-sky-300"
                            title="Flip card for a simple plain-English explanation"
                          >
                            <HelpCircle className="h-3.5 w-3.5" />
                            Explain
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {insightBadge && (
                    <div className="mb-3 rounded-lg border border-sky-500/20 bg-sky-500/5 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200">
                      {insightBadge}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">{children}</div>
                </section>

                {/* Back Face: Plain-English Guide for Non-Analysts */}
                {plainGuide && (
                  <section
                    className={`flip-face flip-face--back flex h-full flex-col justify-between rounded-xl border border-sky-500/25 bg-[var(--bg-inset)] p-5 ${
                      flipped ? 'pointer-events-auto' : 'pointer-events-none'
                    }`}
                    aria-hidden={!flipped}
                  >
                    <div className="space-y-4">
                      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] pb-3">
                        <div>
                          <span className="inline-block rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-sky-600 dark:text-sky-300">
                            Plain-English Guide
                          </span>
                          <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-50">
                            {title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setFlipped(false);
                          }}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-semibold text-sky-600 transition hover:bg-sky-500/20 dark:text-sky-300"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Back to View
                        </button>
                      </div>

                      <div className="space-y-3 text-sm leading-relaxed">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            What this shows
                          </p>
                          <p className="mt-1 text-slate-800 dark:text-slate-100">
                            {plainGuide.summary}
                          </p>
                        </div>

                        {plainGuide.howToRead && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                              How to read it
                            </p>
                            <p className="mt-1 text-slate-700 dark:text-slate-200">
                              {plainGuide.howToRead}
                            </p>
                          </div>
                        )}

                        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                            Key takeaway
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                            {plainGuide.takeaway}
                          </p>
                        </div>
                      </div>
                    </div>

                    <p className="pt-3 text-[11px] text-slate-400">
                      Click “Back to View” to return to the interactive chart.
                    </p>
                  </section>
                )}
              </div>
            </div>
          ),
        },
      ]}
    />
  );
}
