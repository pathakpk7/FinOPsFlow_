import { AlertTriangle, Database, Info, RefreshCw } from 'lucide-react';

export function LoadingState({ label = 'Loading analytical data...' }: { label?: string }) {
  return (
    <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-8 text-center">
      <div className="h-7 w-7 animate-spin rounded-full border-2 border-slate-300 border-t-sky-500 dark:border-slate-700 dark:border-t-sky-400" />
      <p className="text-sm text-slate-600 dark:text-slate-400">{label}</p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-500/5 p-5 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" />
        <div>
          <h3 className="text-sm font-semibold text-rose-700 dark:text-rose-300">
            API Data Unavailable
          </h3>
          <p className="mt-1 text-sm text-rose-600/90 dark:text-rose-200/80">{message}</p>
        </div>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-500/20 dark:text-rose-200"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title = 'No records in selected range',
  description = 'Adjust the date range or filter criteria to inspect available analytical records.',
  actionLabel,
  onAction,
}: {
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-inset)] p-8 text-center">
      <Database className="h-6 w-6 text-slate-400 dark:text-slate-500" />
      <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{title}</p>
      <p className="max-w-md text-xs text-slate-500 dark:text-slate-400">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-2 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-600 transition hover:bg-sky-500/20 dark:text-sky-300"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function InfoBanner({
  title,
  description,
  tone = 'info',
}: {
  title: string;
  description: string;
  tone?: 'info' | 'warning';
}) {
  const styles =
    tone === 'warning'
      ? 'border-amber-500/25 bg-amber-500/5 text-amber-800 dark:text-amber-200'
      : 'border-sky-500/25 bg-sky-500/5 text-sky-800 dark:text-sky-200';
  const iconColor = tone === 'warning' ? 'text-amber-500' : 'text-sky-500';

  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-xs ${styles}`}>
      <Info className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
      <div>
        <span className="font-semibold">{title}: </span>
        <span className="opacity-90">{description}</span>
      </div>
    </div>
  );
}
