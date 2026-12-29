import { Menu, Moon, RefreshCw, RotateCcw, Sun } from 'lucide-react';
import type { DateRangeFilter, NavSection } from '../../types/finops';

interface TopNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  title: string;
  subtitle: string;
  dateRange: DateRangeFilter;
  onDateRangeChange: (next: DateRangeFilter) => void;
  onResetDateRange: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  apiHealthy: boolean | null;
  lastUpdated: Date | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenMobileNav: () => void;
}

export function TopNav({
  activeSection,
  onSelectSection,
  title,
  subtitle,
  dateRange,
  onDateRangeChange,
  onResetDateRange,
  onRefresh,
  isRefreshing,
  apiHealthy,
  lastUpdated,
  theme,
  onToggleTheme,
  onOpenMobileNav,
}: TopNavProps) {
  const hasFilter = Boolean(dateRange.startDate || dateRange.endDate);
  const isCloudCostView = activeSection === 'cloud-costs';
  const isAzurePresetActive =
    dateRange.startDate === '2024-06-01' && dateRange.endDate === '2024-06-19';
  const isOverlapPresetActive =
    dateRange.startDate === '2025-12-10' && dateRange.endDate === '2025-12-31';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-chrome)]/95 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2 text-slate-600 hover:bg-slate-200/60 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-base font-semibold text-slate-900 sm:text-lg dark:text-slate-50">
              {title}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5">
            <span className="hidden text-[11px] font-medium text-slate-400 sm:inline">
              Range
            </span>
            <input
              type="date"
              aria-label="Start date"
              value={dateRange.startDate}
              onChange={(e) =>
                onDateRangeChange({ ...dateRange, startDate: e.target.value })
              }
              className="cursor-pointer bg-transparent text-xs text-slate-700 outline-none dark:text-slate-200"
            />
            <span className="text-xs text-slate-500">to</span>
            <input
              type="date"
              aria-label="End date"
              value={dateRange.endDate}
              onChange={(e) =>
                onDateRangeChange({ ...dateRange, endDate: e.target.value })
              }
              className="cursor-pointer bg-transparent text-xs text-slate-700 outline-none dark:text-slate-200"
            />
            {hasFilter && (
              <button
                type="button"
                onClick={onResetDateRange}
                title="Clear date filter (show all available dates)"
                className="inline-flex items-center gap-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-0.5 text-[11px] font-medium text-slate-600 transition hover:border-sky-500/40 hover:text-sky-600 dark:text-slate-300 dark:hover:text-sky-300"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>

          {isCloudCostView ? (
            <button
              type="button"
              onClick={() =>
                onDateRangeChange(
                  isAzurePresetActive
                    ? { startDate: '', endDate: '' }
                    : { startDate: '2024-06-01', endDate: '2024-06-19' }
                )
              }
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-medium transition xl:inline-flex ${
                isAzurePresetActive
                  ? 'border-sky-500/40 bg-sky-500/15 text-sky-600 dark:text-sky-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-slate-600 hover:border-sky-500/40 hover:text-sky-600 dark:text-slate-300 dark:hover:text-sky-300'
              }`}
              title="Toggle Azure Enterprise Agreement billing period"
            >
              Azure: Jun 1–19, 2024
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (isOverlapPresetActive) {
                  onResetDateRange();
                } else {
                  onDateRangeChange({ startDate: '2025-12-10', endDate: '2025-12-31' });
                  if (activeSection !== 'unit-economics' && activeSection !== 'active-users') {
                    onSelectSection('unit-economics');
                  }
                }
              }}
              className={`hidden rounded-lg border px-2.5 py-1.5 text-xs font-medium transition xl:inline-flex ${
                isOverlapPresetActive
                  ? 'border-amber-500/40 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-inset)] text-slate-600 hover:border-sky-500/40 hover:text-sky-600 dark:text-slate-300 dark:hover:text-sky-300'
              }`}
              title="Toggle validated 22-day Unit Economics overlap"
            >
              Overlap: Dec 10–31, 2025
            </button>
          )}

          <div className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-2.5 py-1.5 text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                apiHealthy === true
                  ? 'bg-emerald-500'
                  : apiHealthy === false
                    ? 'bg-rose-500'
                    : 'bg-amber-400'
              }`}
            />
            <span className="hidden text-slate-600 sm:inline dark:text-slate-300">
              {apiHealthy === true
                ? 'DuckDB API Live'
                : apiHealthy === false
                  ? 'API Offline'
                  : 'Checking API'}
            </span>
            {lastUpdated && (
              <span className="hidden text-[11px] text-slate-400 md:inline">
                {lastUpdated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            )}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh dashboard data"
              className="rounded p-0.5 text-slate-500 transition hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:text-slate-100"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Toggle color theme"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-2 text-slate-600 transition hover:border-sky-500/40 dark:text-slate-300"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
