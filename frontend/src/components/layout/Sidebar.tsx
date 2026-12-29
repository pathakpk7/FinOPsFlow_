import {
  Activity,
  Building2,
  Cloud,
  DollarSign,
  Home,
  Layers,
  LayoutDashboard,
  Scale,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import type { NavSection } from '../../types/finops';

export interface NavItem {
  id: NavSection;
  label: string;
  subtitle: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', subtitle: 'Platform overview', icon: Home },
  { id: 'overview', label: 'Overview', subtitle: 'Executive summary', icon: LayoutDashboard },
  { id: 'cloud-costs', label: 'Cloud Costs', subtitle: 'Daily & monthly spend', icon: DollarSign },
  { id: 'unit-economics', label: 'Unit Economics', subtitle: 'CPAU & shared cost', icon: Scale },
  { id: 'active-users', label: 'Active Users', subtitle: 'DAU & product mix', icon: Users },
  { id: 'providers', label: 'Providers', subtitle: 'AWS & Azure split', icon: Cloud },
  { id: 'services', label: 'Services', subtitle: 'Category & SKU spend', icon: Layers },
  { id: 'accounts', label: 'Accounts', subtitle: 'Billing & sub-accounts', icon: Building2 },
  { id: 'anomalies', label: 'Anomalies & Tags', subtitle: 'Outliers & cost centers', icon: ShieldAlert },
];

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelect,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-5">
          <button
            type="button"
            onClick={() => {
              onSelect('home');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-500/15 text-sky-500 ring-1 ring-sky-500/30">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                FinOpsFlow
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Cost &amp; Unit Economics
              </p>
            </div>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1 p-3" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect(item.id);
                  onCloseMobile();
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left transition ${
                  active
                    ? 'bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/25 dark:text-sky-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active ? 'text-sky-500 dark:text-sky-400' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{item.label}</p>
                  <p className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                    {item.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[var(--border-subtle)] p-4 text-[11px] text-slate-500 dark:text-slate-400">
        <p className="font-medium text-slate-700 dark:text-slate-300">FOCUS 1.0 Analytics</p>
        <p className="mt-0.5">Read-only DuckDB intelligence</p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-chrome)] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--bg-chrome)]">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
