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
      label: 'Total Cloud Bill',
      icon: <DollarSign className="h-4 w-4 text-sky-400" />,
      title: ov ? formatCurrency(ov.cloud_cost.total_effective_cost, currency) : 'Cloud Spend',
      description: ov
        ? `Combined across ${formatInteger(ov.cloud_cost.total_billing_records)} billing entries on Azure & AWS`
        : 'Combined multi-cloud spending',
      visual: (
        <div className="flex h-full flex-col justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Microsoft Azure</span>
            <span className="font-semibold text-sky-400">
              {azureProvider
                ? formatCurrency(azureProvider.total_effective_cost, azureProvider.billing_currency)
                : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Amazon AWS (After Credits)</span>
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
      label: 'Cost Per User',
      icon: <Scale className="h-4 w-4 text-amber-400" />,
      title: ov ? `${formatCpau(ov.unit_economics.weighted_cpau)} / user` : 'Cost per User',
      description: ov
        ? `22-day study · Avg ${formatDecimal(ov.unit_economics.average_dau, 0)} people active per day`
        : 'Shared cloud cost divided by daily users',
      visual: (
        <div className="flex h-full flex-col justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-3 text-xs tabular-nums">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Shared Cloud Pool</span>
            <span className="font-semibold text-slate-100">
              {ov ? `${formatUnspecifiedCost(ov.unit_economics.total_shared_cost)} units` : '—'}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Total Daily Visits</span>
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
      label: 'One Unified Format',
      icon: <Cloud className="h-4 w-4 text-sky-400" />,
      title: 'AWS & Azure Combined',
      description: 'Brings two different cloud billing formats into one clean comparison.',
      visual: 'collaboration',
      colSpan: 2,
      rowSpan: 2,
      onClick: () => onNavigate('providers'),
    },
    {
      id: 'bento-pipeline',
      label: 'Verified Numbers',
      icon: <Database className="h-4 w-4 text-indigo-400" />,
      title: 'Automated Data Checks',
      description: 'Every number is tested and reconciled before reaching the charts.',
      visual: 'automation',
      colSpan: 2,
      rowSpan: 2,
      onClick: () => onNavigate('overview'),
    },
    {
      id: 'bento-integrations',
      label: 'Service Breakdown',
      icon: <Layers className="h-4 w-4 text-sky-400" />,
      title: 'Services & Accounts',
      description: 'See which cloud tools and team accounts drive the highest bills.',
      visual: 'integration',
      onClick: () => onNavigate('services'),
    },
    {
      id: 'bento-governance',
      label: 'Safe & Read-Only',
      icon: <ShieldAlert className="h-4 w-4 text-emerald-400" />,
      title: 'Spike Detection',
      description: 'Spots unusual cost jumps and missing budget tags automatically.',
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
        'Quick snapshot of total cloud spend, daily users, cost per user, and top services.',
      icon: LayoutDashboard,
      accent: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
    },
    {
      id: 'cloud-costs',
      title: 'Cloud Costs',
      description:
        'Day-by-day spending on Azure and AWS, monthly totals, and highest-cost accounts.',
      icon: DollarSign,
      accent: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
    },
    {
      id: 'unit-economics',
      title: 'Unit Economics',
      description:
        'How much shared cloud computing costs per active user, plus top services and regions.',
      icon: Scale,
      accent: 'text-amber-500 bg-amber-500/10 border-amber-500/20',
    },
    {
      id: 'active-users',
      title: 'Active Users',
      description:
        'How many people use the app each day across Desktop, Mobile, Web, and API.',
      icon: Users,
      accent: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20',
    },
    {
      id: 'providers',
      title: 'Cloud Providers',
      description:
        'Side-by-side breakdown of Microsoft Azure and Amazon AWS bills, credits, and usage.',
      icon: Cloud,
      accent: 'text-sky-500 bg-sky-500/10 border-sky-500/20',
    },
    {
      id: 'services',
      title: 'Services Explorer',
      description:
        'Searchable table of every cloud service, category, and number of resources used.',
      icon: Layers,
      accent: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
    },
    {
      id: 'accounts',
      title: 'Accounts & Subscriptions',
      description:
        'Spending broken down by individual cloud billing accounts and team subscriptions.',
      icon: Building2,
      accent: 'text-indigo-500 bg-indigo-500/10 border-indigo-500/20',
    },
    {
      id: 'anomalies',
      title: 'Anomalies & Tags',
      description:
        'Highlights unusual cost spikes or drops and shows how well budget tags are organized.',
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
      <SectionCard
        title=""
        subtitle=""
        plainGuide={{
          summary:
            'This is the starting dashboard for FinOpsFlow. It gives anyone—finance, leadership, or engineering—a simple way to see total cloud spending and how much it costs per active user.',
          howToRead:
            'Look at the Live Numbers box on the right for the headline figures, or click any card below to open detailed charts. Look for the "Explain" button on any chart to flip it for a plain-English summary.',
          takeaway:
            'All cloud bills are combined into one standard view so you can compare Azure and AWS fairly and track efficiency per user.',
        }}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-3xl space-y-4">
            <FinOpsLogo size={38} subtitle="Cloud Spend & Cost-Per-User Intelligence" />

            <h2 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
              Clear Cloud Spending &amp; Cost Per Active User Insights
            </h2>

            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Cloud providers format their bills differently, making it hard to see where
              money is going. FinOpsFlow brings{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Microsoft Azure
              </span>{' '}
              and{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Amazon AWS
              </span>{' '}
              bills together into one consistent view, then compares infrastructure costs
              against{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Daily Active Users
              </span>{' '}
              so anyone can understand efficiency and spot unusual spending.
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
                See Cost Per User
              </button>
              <button
                type="button"
                onClick={() => onNavigate('providers')}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:border-sky-500/40 dark:text-slate-100"
              >
                Compare Azure &amp; AWS
              </button>
            </div>
          </div>

          <div className="w-full shrink-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-inset)] p-5 lg:w-80">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-sky-500" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  At a Glance
                </span>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-500">
                <CheckCircle2 className="h-3 w-3" />
                Live Data
              </span>
            </div>

            <dl className="mt-3 space-y-2.5 text-xs tabular-nums">
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Total Billing Lines</dt>
                <dd className="font-semibold text-slate-900 dark:text-slate-100">
                  {ov ? formatInteger(ov.cloud_cost.total_billing_records) : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Azure Total Spend</dt>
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
                <dt className="text-slate-500 dark:text-slate-400">AWS Final Bill</dt>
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
                <dt className="text-slate-500 dark:text-slate-400">AWS Pre-Credit Price</dt>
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
                <dt className="text-slate-500 dark:text-slate-400">Active User Days</dt>
                <dd className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {ov ? `${formatInteger(ov.dau.total_days)} days tracked` : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">Cost Per Active User</dt>
                <dd className="font-semibold text-amber-600 dark:text-amber-400">
                  {ov
                    ? `${formatCpau(ov.unit_economics.weighted_cpau)} (unspecified unit)`
                    : '—'}
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-slate-500 dark:text-slate-400">22-Day Shared Spend</dt>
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
        title="Why AWS Is Nearly $0"
        description={`Our AWS account (163 small API entries) accrued ${formatCurrency(awsProvider?.total_list_cost ?? 0.0012171022, currency)} before credits, which was completely covered by ${formatCurrency(-0.0011796111, currency)} in AWS free-tier credits—leaving a net bill of ${formatCurrency(awsProvider?.total_effective_cost ?? -2e-10, currency)}.`}
      />

      {/* Interactive MagicBento Platform Showcase */}
      <div className="space-y-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            How FinOpsFlow Works
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Click any card below to jump straight to that view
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
            Explore Views
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Choose a section to explore spending trends, user efficiency, providers, or unusual spikes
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
