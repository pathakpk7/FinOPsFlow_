import { apiGet } from './client';
import type {
  AccountsResponse,
  AllocationResponse,
  AnomaliesResponse,
  ApiHealthResponse,
  ChargeBreakdownResponse,
  CostFlowMetric,
  CostFlowResponse,
  CostFlowView,
  CpauResponse,
  DailyCostResponse,
  DateRangeFilter,
  DauResponse,
  OverviewResponse,
  ProvidersResponse,
  ServicesResponse,
} from '../types/finops';

function toDateParams(dateRange?: DateRangeFilter): Record<string, string | undefined> {
  if (!dateRange) return {};
  return {
    start_date: dateRange.startDate || undefined,
    end_date: dateRange.endDate || undefined,
  };
}

export const finopsApi = {
  getHealth: (signal?: AbortSignal) =>
    apiGet<ApiHealthResponse>('/api/health', undefined, signal),

  getOverview: (dateRange?: DateRangeFilter, signal?: AbortSignal) =>
    apiGet<OverviewResponse>('/api/dashboard/overview', toDateParams(dateRange), signal),

  getDailyCost: (dateRange?: DateRangeFilter, signal?: AbortSignal) =>
    apiGet<DailyCostResponse>('/api/dashboard/daily-cost', toDateParams(dateRange), signal),

  getDau: (dateRange?: DateRangeFilter, signal?: AbortSignal) =>
    apiGet<DauResponse>('/api/dashboard/dau', toDateParams(dateRange), signal),

  getCpau: (dateRange?: DateRangeFilter, signal?: AbortSignal) =>
    apiGet<CpauResponse>('/api/dashboard/cpau', toDateParams(dateRange), signal),

  getProviders: (signal?: AbortSignal) =>
    apiGet<ProvidersResponse>('/api/dashboard/providers', undefined, signal),

  getServices: (
    filters?: { provider?: string; category?: string },
    signal?: AbortSignal
  ) =>
    apiGet<ServicesResponse>(
      '/api/dashboard/services',
      {
        provider: filters?.provider || undefined,
        category: filters?.category || undefined,
      },
      signal
    ),

  getAccounts: (provider?: string, signal?: AbortSignal) =>
    apiGet<AccountsResponse>(
      '/api/dashboard/accounts',
      { provider: provider || undefined },
      signal
    ),

  getChargeBreakdown: (signal?: AbortSignal) =>
    apiGet<ChargeBreakdownResponse>('/api/dashboard/charge-breakdown', undefined, signal),

  getCostFlow: (
    options?: {
      dateRange?: DateRangeFilter;
      metric?: CostFlowMetric;
      view?: CostFlowView;
    },
    signal?: AbortSignal
  ) =>
    apiGet<CostFlowResponse>(
      '/api/dashboard/cost-flow',
      {
        ...toDateParams(options?.dateRange),
        metric: options?.metric || 'effective_cost',
        view: options?.view || 'hierarchy',
      },
      signal
    ),

  getAllocation: (dateRange?: DateRangeFilter, signal?: AbortSignal) =>
    apiGet<AllocationResponse>('/api/dashboard/allocation', toDateParams(dateRange), signal),

  getAnomalies: (signal?: AbortSignal) =>
    apiGet<AnomaliesResponse>('/api/dashboard/anomalies', undefined, signal),
};
