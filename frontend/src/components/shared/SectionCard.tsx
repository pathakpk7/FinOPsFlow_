import type { ReactNode } from 'react';
import { BentoGrid } from './BentoGrid';

interface SectionCardProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}

export function SectionCard({ title, subtitle, action, children }: SectionCardProps) {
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
          id: title,
          content: (
            <section className="flex h-full flex-col">
              {(title || subtitle || action) && (
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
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
                  {action && <div>{action}</div>}
                </div>
              )}
              <div className="min-w-0 flex-1">{children}</div>
            </section>
          ),
        },
      ]}
    />
  );
}
