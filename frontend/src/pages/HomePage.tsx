import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Cloud,
  Database,
  DollarSign,
  Layers,
  LayoutDashboard,
  Scale,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { finopsApi } from '../api/finopsApi';
import { SectionCard } from '../components/shared/SectionCard';
import { ErrorState, InfoBanner } from '../components/shared/StateNotice';
import { useApiQuery } from '../hooks/useApiQuery';
import type { NavSection } from '../types/finops';
import {
  formatCpau,
  formatCurrency,
  formatInteger,
  formatUnspecifiedCost,
} from '../utils/formatters';

interface HomePageProps {
  refreshTrigger: number;
  onNavigate: (section: NavSection) => void;
}

export function HomePage({ refreshTrigger, onNavigate }: HomePageProps) {
  const health = useApiQuery(
    (signal) => finopsApi.getHealth(signal),
    [],
    refreshTrigger
  );
  const overview = useApiQuery(
    (signal) => finopsApi.getOverview(undefined, signal),
    [],
    refreshTrigger
  );
  const providers = useApiQuery(
    (signal) => finopsApi.getProviders(signal),
    [],
    refreshTrigger
  );

  const ov = overview.data;
  const currency = ov?.cloud_cost.billing_currency ?? null;
  const awsProvider = providers.data?.records.find((p) => p.source_provider === 'AWS');
  const azureProvider = providers.data?.records.find(
    (p) => p.source_provider === 'Azure'
  );

  const pipelineStages = [
    {
      step: '01 · Billing Ingestion',
      detail:
        'Ingests AWS CUR 2.0 Parquet exports, Azure EA billing CSVs, and application usage telemetry into structured columnar storage.',
    },
    {
      step: '02 · FOCUS 1.0 Schema',
      detail:
        'Aligns multi-cloud billing records into standardized FOCUS 1.0 dimensions across providers, services, accounts, and charge categories.',
    },
    {
      step: '03 · DuckDB & dbt Marts',
      detail:
        'Transforms normalized billing and usage datasets through validated SQL staging, intermediate, and analytical mart models.',
    },
    {
      step: '04 · Live Analytics',
      detail:
        'Serves real-time queries for cloud spend trends, provider splits, unit economics (CPAU), and statistical spend anomalies.',
    },
  ];

  const moduleCards: Array<{
    id: NavSection;
    title: string;
    description: string;
    icon: typeof LayoutDashboard;
    accent: string;
  }> = [
    {
      id: 'overview',
      title: 'Executive Overview',
      description:
        'Cross-cloud KPIs, daily spend trajectory, DAU vs shared cost correlation, and top services.',
      icon: LayoutDashboard,
      accent: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
    },
    {
      id: 'cloud-costs',
      title: 'Cloud Costs',
      description:
        'Separate Azure & AWS daily trends, monthly rollups, billing record volume, and top accounts.',
      icon: DollarSign,
      accent: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
    },
    {
      id: 'unit-economics',
      title: 'Unit Economics (CPAU)',
      description:
        '22-day overlap linking shared compute and data spend to DAU, broken down by service and region.',
      icon: Scale,
      accent: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
    },
    {
      id: 'active-users',
      title: 'Active Users (DAU)',
      description:
        '365-day user telemetry, monthly averages, multi-product adoption depth, and surface mix.',
      icon: Users,
      accent: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
    },
    {
      id: 'providers',
      title: 'Cloud Providers',
      description:
        'Dedicated Azure EA and AWS CUR 2.0 breakdowns with exact credit, tax, and list-cost reconciliation.',
      icon: Cloud,
      accent: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
    },
    {
      id: 'services',
      title: 'Services Explorer',
      description:
        'Filterable ledger across 80 service-category entries with resource counts and effective spend.',
      icon: Layers,
      accent: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
    },
    {
      id: 'accounts',
      title: 'Accounts & Subscriptions',
      description:
        'Cost allocation across all 13 cloud billing accounts and subscriptions with resource density.',
      icon: Building2,
      accent: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
    },
    {
      id: 'anomalies',
      title: 'Anomalies & Tags',
      description:
        'Z-score spend and CPAU outlier detection alongside Cost Center and Resource Group hygiene.',
      icon: ShieldAlert,
      accent: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
    },
  ];

  return (
    <div className="animate-page-enter space-y-6">
      {(health.error || overview.error) && (
        <ErrorState
          message={health.error || overview.error || 'Unable to connect to API'}
          onRetry={() => {
            health.refetch();
            overview.refetch();
          }}
        />
      )}

      {/* Product Hero */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/25 bg-sky-500/10 px-3 py-1 text-xs font-medium text-sky-600 dark:text-sky-300">
              <Activity className="h-3.5 w-3.5" />
              FinOpsFlow · Cloud Cost Intelligence &amp; Unit Economics
            </div>

            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
              Multi-Cloud Spend Visibility &amp; Cost Per Active User Analytics
            </h2>

            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              FinOpsFlow normalizes AWS Cost and Usage Reports and Azure Enterprise
              Agreement billing into the{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                FOCUS 1.0
              </span>{' '}
              standard inside{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                DuckDB
              </span>
              , pairing standardized cloud expenditure with{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Daily Active Users (DAU)
              </span>{' '}
              telemetry to surface true unit economics, provider reconciliations, and
              spending anomalies.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('overview')}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-500 px-4 py-2.5 text-xs font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Open Executive Overview
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('unit-economics')}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-sky-500/40 dark:text-slate-100"
              >
                Explore Unit Economics
              </button>
              <button
                type="button"
                onClick={() => onNavigate('providers')}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-sky-500/40 dark:text-slate-100"
              >
                Azure &amp; AWS Breakdown
              </button>
            </div>
          </div>

          {/* Live Database Summary */}
          <div className="w-full shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 lg:w-80">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-sky-500" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Live Analytics Snapshot
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-500">
                <CheckCircle2 className="h-3 w-3" />
                {health.data?.mode ?? 'CONNECTING'}
              </span>
            </div>

            <dl className="mt-3 space-y-2.5 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Analytical Models</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100">
                  {health.data ? formatInteger(health.data.models_available.length) : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">FOCUS Billing Rows</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100">
                  {ov ? formatInteger(ov.cloud_cost.total_billing_records) : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Azure Effective Spend</dt>
                <dd className="font-semibold text-sky-600 dark:text-sky-400">
                  {azureProvider
                    ? formatCurrency(
                        azureProvider.total_effective_cost,
                        azureProvider.billing_currency
                      )
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">AWS Net Effective</dt>
                <dd className="font-semibold text-amber-600 dark:text-amber-400">
                  {awsProvider
                    ? formatCurrency(
                        awsProvider.total_effective_cost,
                        awsProvider.billing_currency
                      )
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">AWS Gross List Cost</dt>
                <dd className="font-medium text-slate-700 dark:text-slate-200">
                  {awsProvider
                    ? formatCurrency(
                        awsProvider.total_list_cost,
                        awsProvider.billing_currency
                      )
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2">
                <dt className="text-slate-500 dark:text-slate-400">DAU Tracked Days</dt>
                <dd className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {ov ? `${formatInteger(ov.dau.total_days)} days` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Weighted CPAU</dt>
                <dd className="font-semibold text-amber-600 dark:text-amber-400">
                  {ov
                    ? `${formatCpau(ov.unit_economics.weighted_cpau)} (unspecified)`
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">22-Day Shared Cost</dt>
                <dd className="font-medium text-slate-700 dark:text-slate-200">
                  {ov
                    ? `${formatUnspecifiedCost(ov.unit_economics.total_shared_cost)} units`
                    : '—'}
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <InfoBanner
        title="AWS Net Cost Reconciliation"
        description={`AWS CUR records (163 rows, account 704502241911) total ${formatCurrency(0.0011796109, currency)} in Usage and ${formatCurrency(awsProvider?.total_list_cost ?? 0.0012171022, currency)} in List Cost, offset by ${formatCurrency(-0.0011796111, currency)} in free-tier credits for a net total of ${formatCurrency(awsProvider?.total_effective_cost ?? -2e-10, currency)}.`}
      />

      {/* Platform Architecture */}
      <SectionCard
        title="Data Pipeline Architecture"
        subtitle="End-to-end flow from raw cloud billing exports to standardized unit economics"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {pipelineStages.map((stage) => (
            <div
              key={stage.step}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 transition duration-200 hover:-translate-y-0.5 hover:border-sky-500/35"
            >
              <div className="flex items-center gap-2 text-xs font-semibold text-sky-600 dark:text-sky-400">
                <Database className="h-3.5 w-3.5" />
                {stage.step}
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {stage.detail}
              </p>
            </div>
          ))}
        </div>
      </SectionCard>

      {/* Analytics Modules */}
      <SectionCard
        title="Analytics Modules"
        subtitle="Explore cloud expenditure, unit economics, user telemetry, and tagging governance"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {moduleCards.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => onNavigate(mod.id)}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:border-sky-500/40"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex rounded-lg border p-2 ${mod.accent}`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-sky-500" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {mod.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {mod.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </SectionCard>
    </div>
  );
}
