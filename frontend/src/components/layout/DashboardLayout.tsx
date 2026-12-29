import { useState, type ReactNode } from 'react';
import type { DateRangeFilter, NavSection } from '../../types/finops';
import { NAV_ITEMS, Sidebar } from './Sidebar';
import { TopNav } from './TopNav';

interface DashboardLayoutProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  dateRange: DateRangeFilter;
  onDateRangeChange: (next: DateRangeFilter) => void;
  onResetDateRange: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  apiHealthy: boolean | null;
  lastUpdated: Date | null;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  children: ReactNode;
}

export function DashboardLayout({
  activeSection,
  onSelectSection,
  dateRange,
  onDateRangeChange,
  onResetDateRange,
  onRefresh,
  isRefreshing,
  apiHealthy,
  lastUpdated,
  theme,
  onToggleTheme,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const currentItem = NAV_ITEMS.find((item) => item.id === activeSection) ?? NAV_ITEMS[0];

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)] text-slate-900 dark:text-slate-100">
      <Sidebar
        activeSection={activeSection}
        onSelect={onSelectSection}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav
          activeSection={activeSection}
          onSelectSection={onSelectSection}
          title={currentItem.label}
          subtitle={currentItem.subtitle}
          dateRange={dateRange}
          onDateRangeChange={onDateRangeChange}
          onResetDateRange={onResetDateRange}
          onRefresh={onRefresh}
          isRefreshing={isRefreshing}
          apiHealthy={apiHealthy}
          lastUpdated={lastUpdated}
          theme={theme}
          onToggleTheme={onToggleTheme}
          onOpenMobileNav={() => setMobileOpen(true)}
        />

        <main
          key={activeSection}
          className="animate-page-enter mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
