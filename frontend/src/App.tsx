import { useEffect, useState } from 'react';
import { finopsApi } from './api/finopsApi';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { ThemeModeProvider } from './components/shared/BentoGrid';
import { AccountsPage } from './pages/AccountsPage';
import { ActiveUsersPage } from './pages/ActiveUsersPage';
import { AnomaliesPage } from './pages/AnomaliesPage';
import { CloudCostsPage } from './pages/CloudCostsPage';
import { CostFlowPage } from './pages/CostFlowPage';
import { HomePage } from './pages/HomePage';
import { OverviewPage } from './pages/OverviewPage';
import { ProvidersPage } from './pages/ProvidersPage';
import { ServicesPage } from './pages/ServicesPage';
import { UnitEconomicsPage } from './pages/UnitEconomicsPage';
import type { DateRangeFilter, NavSection } from './types/finops';

const EMPTY_DATE_RANGE: DateRangeFilter = { startDate: '', endDate: '' };

export function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [dateRange, setDateRange] = useState<DateRangeFilter>(EMPTY_DATE_RANGE);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [apiHealthy, setApiHealthy] = useState<boolean | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const controller = new AbortController();
    setIsRefreshing(true);
    finopsApi
      .getHealth(controller.signal)
      .then((res) => {
        setApiHealthy(res.status === 'ok');
        setLastUpdated(new Date());
      })
      .catch((err: unknown) => {
        if ((err as Error)?.name !== 'AbortError') {
          setApiHealthy(false);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsRefreshing(false);
        }
      });
    return () => controller.abort();
  }, [refreshTrigger]);

  const handleRefresh = () => {
    setRefreshTrigger((prev) => prev + 1);
  };

  return (
    <ThemeModeProvider theme={theme}>
      <DashboardLayout
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        onResetDateRange={() => setDateRange(EMPTY_DATE_RANGE)}
        onRefresh={handleRefresh}
        isRefreshing={isRefreshing}
        apiHealthy={apiHealthy}
        lastUpdated={lastUpdated}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      >
      {activeSection === 'home' && (
        <HomePage
          refreshTrigger={refreshTrigger}
          onNavigate={setActiveSection}
        />
      )}
      {activeSection === 'overview' && (
        <OverviewPage
          dateRange={dateRange}
          refreshTrigger={refreshTrigger}
          onNavigate={setActiveSection}
        />
      )}
      {activeSection === 'cloud-costs' && (
        <CloudCostsPage
          dateRange={dateRange}
          refreshTrigger={refreshTrigger}
          onResetDateRange={() => setDateRange(EMPTY_DATE_RANGE)}
        />
      )}
      {activeSection === 'cost-flow' && (
        <CostFlowPage dateRange={dateRange} refreshTrigger={refreshTrigger} />
      )}
      {activeSection === 'unit-economics' && (
        <UnitEconomicsPage dateRange={dateRange} refreshTrigger={refreshTrigger} />
      )}
      {activeSection === 'active-users' && (
        <ActiveUsersPage dateRange={dateRange} refreshTrigger={refreshTrigger} />
      )}
      {activeSection === 'providers' && (
        <ProvidersPage refreshTrigger={refreshTrigger} />
      )}
      {activeSection === 'services' && (
        <ServicesPage refreshTrigger={refreshTrigger} />
      )}
      {activeSection === 'accounts' && (
        <AccountsPage refreshTrigger={refreshTrigger} />
      )}
      {activeSection === 'anomalies' && (
        <AnomaliesPage refreshTrigger={refreshTrigger} />
      )}
      </DashboardLayout>
    </ThemeModeProvider>
  );
}

export default App;
