import {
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
import { BentoGrid } from '../components/shared/BentoGrid';
import { FinOpsLogo } from '../components/shared/FinOpsLogo';
import { SectionCard } from '../components/shared/SectionCard';
import { ErrorState, InfoBanner } from '../components/shared/StateNotice';
import type { MagicBentoItem } from '../components/ui/MagicBento';
import { useApiQuery } from '../hooks/useApiQuery';
import type { NavSection } from '../types/finops';
import {
  formatCpau,
  formatCurrency,
  formatDecimal,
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

  const showcaseItems: MagicBentoItem[] = [
    {
      id: 'bento-cost',
      label: 'FOCUS 1.0 Spend',
      icon: <DollarSign className="h-4 w-4 text-sky-400" />,
      title: ov ? formatCurrency(ov.cloud_cost.total_effective_cost, currency) : 'Cloud Spend',
      description: ov
        ? `${formatInteger(ov.cloud_cost.total_billing_records)} billing rows across ${formatInteger(ov.cloud_cost.provider_count)} providers`
        : 'Unified multi-cloud billing totals',
      visual: (
        <div className="flex h-full flex-col justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Azure EA</span>
            <span className="font-semibold text-sky-400">
              {azureProvider
                ? formatCurrency(azureProvider.total_effective_cost, azureProvider.billing_currency)
                : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">AWS CUR Net</span>
            <span className="font-semibold text-amber-400">
              {awsProvider
                ? formatCurrency(awsProvider.total_effective_cost, awsProvider.billing_currency)
                : '—'}
            </span>
          </div>
        </div>
      ),
      onClick: () => onNavigate('cloud-costs'),
    },
    {
      id: 'bento-cpau',
      label: 'Unit Economics',
      icon: <Scale className="h-4 w-4 text-amber-400" />,
      title: ov ? `${formatCpau(ov.unit_economics.weighted_cpau)} CPAU` : 'Unit Economics',
      description: ov
        ? `${formatInteger(ov.unit_economics.overlap_days)}-day overlap · Avg DAU ${formatDecimal(ov.unit_economics.average_dau, 1)}`
        : 'Cost per active user allocation',
      visual: (
        <div className="flex h-full flex-col justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Shared Pool</span>
            <span className="font-semibold text-slate-100">
              {ov ? `${formatUnspecifiedCost(ov.unit_economics.total_shared_cost)} units` : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">User-Days</span>
            <span className="font-semibold text-emerald-400">
              {ov ? formatInteger(ov.unit_economics.total_active_user_days) : '—'}
            </span>
          </div>
        </div>
      ),
      onClick: () => onNavigate('unit-economics'),
    },
    {
      id: 'bento-focus',
      label: 'Cross-Cloud Normalization',
      icon: <Cloud className="h-4 w-4 text-sky-400" />,
      title: 'FOCUS 1.0 Alignment',
      description: 'Standardizes AWS CUR 2.0 and Azure EA records into a single analytical schema.',
      visual: 'collaboration',
      colSpan: 2,
      rowSpan: 2,
      onClick: () => onNavigate('providers'),
    },
    {
      id: 'bento-pipeline',
      label: 'Validated Warehouse',
      icon: <Database className="h-4 w-4 text-indigo-400" />,
      title: 'DuckDB & dbt Pipeline',
      description: 'Automated SQL staging, intermediate billing union, and tested analytical marts.',
      visual: 'automation',
      colSpan: 2,
      rowSpan: 2,
      onClick: () => onNavigate('overview'),
    },
    {
      id: 'bento-integrations',
      label: 'Multi-Source Connectors',
      icon: <Layers className="h-4 w-4 text-sky-400" />,
      title: 'Unified Services',
      description: '80 service-category entries across 13 cloud billing subscriptions.',
      visual: 'integration',
      onClick: () => onNavigate('services'),
    },
    {
      id: 'bento-governance',
      label: 'Audit & Governance',
      icon: <ShieldAlert className="h-4 w-4 text-emerald-400" />,
      title: 'Read-Only Access',
      description: 'Non-destructive DuckDB connection with statistical anomaly checks.',
      visual: 'security',
      onClick: () => onNavigate('anomalies'),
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

  const moduleBentoItems: MagicBentoItem[] = moduleCards.map((mod) => {
    const Icon = mod.icon;
    return {
      id: mod.id,
      onClick: () => onNavigate(mod.id),
      content: (
        <div className="group flex h-full flex-col justify-between text-left">
          <div>
            <div className="flex items-center justify-between">
              <span className={`inline-flex rounded-lg border p-2 ${mod.accent}`}>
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
        </div>
      ),
    };
  });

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
      <SectionCard title="" subtitle="">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-3xl space-y-4">
            <FinOpsLogo size={38} subtitle="Cloud Cost Intelligence & Unit Economics" />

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
      </SectionCard>

      <InfoBanner
        title="AWS Net Cost Reconciliation"
        description={`AWS CUR records (163 rows, account 704502241911) total ${formatCurrency(0.0011796109, currency)} in Usage and ${formatCurrency(awsProvider?.total_list_cost ?? 0.0012171022, currency)} in List Cost, offset by ${formatCurrency(-0.0011796111, currency)} in free-tier credits for a net total of ${formatCurrency(awsProvider?.total_effective_cost ?? -2e-10, currency)}.`}
      />

      {/* Interactive MagicBento Platform Showcase */}
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Platform Architecture
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Interactive capabilities across FOCUS normalization, DuckDB/dbt transforms, and read-only analytics
          </p>
        </div>
        <BentoGrid
          items={showcaseItems}
          columns={4}
          rowHeight={190}
          autoHeight={false}
          gap={14}
          radius={16}
          textAutoHide
        />
      </div>

      {/* Analytics Modules Bento */}
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            Analytics Modules
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Select any module to inspect live cloud expenditure, unit economics, user telemetry, and tagging governance
          </p>
        </div>
        <BentoGrid
          items={moduleBentoItems}
          columns={4}
          rowHeight={164}
          autoHeight
          gap={14}
          radius={14}
        />
      </div>
    </div>
  );
}
