export type NavSection =
  | 'home'
  | 'overview'
  | 'cloud-costs'
  | 'unit-economics'
  | 'active-users'
  | 'providers'
  | 'services'
  | 'accounts'
  | 'anomalies';

export interface DateRangeFilter {
  startDate: string;
  endDate: string;
}

export interface ApiHealthResponse {
  status: string;
  mode: string;
  database: string;
  models_available: string[];
}

export interface OverviewResponse {
  cloud_cost: {
    total_billed_cost: number | null;
    total_effective_cost: number | null;
    total_list_cost: number | null;
    total_billing_records: number;
    active_days: number;
    billing_currency: string | null;
    currencies: string[];
    provider_count: number;
    date_range: {
      min_date: string | null;
      max_date: string | null;
    };
  };
  dau: {
    total_days: number;
    total_active_user_days: number;
    average_dau: number | null;
    min_dau: number | null;
    max_dau: number | null;
    date_range: {
      min_date: string | null;
      max_date: string | null;
    };
  };
  unit_economics: {
    overlap_days: number;
    total_shared_cost: number | null;
    total_credits: number | null;
    billing_record_count: number;
    total_active_user_days: number;
    average_dau: number | null;
    min_dau: number | null;
    max_dau: number | null;
    weighted_cpau: number | null;
    average_daily_cpau: number | null;
    currency: string | null;
    cost_unit: string | null;
    date_range: {
      min_date: string | null;
      max_date: string | null;
    };
  };
}

export interface DailyCloudCostRecord {
  charge_date: string;
  billing_currency: string;
  total_billed_cost: number | null;
  total_effective_cost: number | null;
  total_list_cost: number | null;
  billing_record_count: number;
  provider_count: number;
}

export interface MonthlyCloudCostRecord {
  month: string;
  billing_currency: string;
  total_billed_cost: number | null;
  total_effective_cost: number | null;
  total_list_cost: number | null;
  billing_record_count: number;
  active_days: number;
}

export interface ProviderDailyCostRecord {
  source_provider: string;
  charge_date: string;
  billing_currency: string;
  total_billed_cost: number | null;
  total_effective_cost: number | null;
  total_list_cost: number | null;
  billing_record_count: number;
}

export interface DailyCostResponse {
  date_bounds: {
    min_date: string | null;
    max_date: string | null;
  };
  daily: DailyCloudCostRecord[];
  monthly: MonthlyCloudCostRecord[];
  by_provider: {
    AWS: ProviderDailyCostRecord[];
    Azure: ProviderDailyCostRecord[];
  };
}

export interface DauRecord {
  activity_date: string;
  daily_active_users: number;
}

export interface ProductMixRecord {
  products_used: string;
  user_day_count: number;
}

export interface MultiProductCountRecord {
  product_count: number;
  user_day_count: number;
  distinct_users: number;
  active_days: number;
  top_combination: string | null;
  top_combination_count: number;
}

export interface DauResponse {
  date_bounds: {
    min_date: string | null;
    max_date: string | null;
  };
  summary: {
    total_days: number;
    total_active_user_days: number;
    average_dau: number | null;
    min_dau: number | null;
    max_dau: number | null;
  };
  records: DauRecord[];
  product_mix: ProductMixRecord[];
  multi_product_counts: MultiProductCountRecord[];
}

export interface CpauRecord {
  usage_date: string;
  total_cost: number | null;
  total_credits: number | null;
  billing_record_count: number;
  daily_active_users: number;
  cost_per_active_user: number | null;
}

export interface SyntheticServiceBreakdown {
  service: string;
  billing_record_count: number;
  total_cost: number | null;
  total_credits: number | null;
}

export interface SyntheticRegionBreakdown {
  region: string;
  billing_record_count: number;
  total_cost: number | null;
  total_credits: number | null;
}

export interface CpauResponse {
  metadata: {
    currency: string | null;
    cost_unit: string | null;
    credits_retained_separately: boolean;
    note: string;
  };
  date_bounds: {
    min_date: string | null;
    max_date: string | null;
  };
  summary: {
    overlap_days: number;
    total_cost: number | null;
    total_credits: number | null;
    billing_record_count: number;
    total_active_user_days: number;
    average_dau: number | null;
    min_dau: number | null;
    max_dau: number | null;
    weighted_cpau: number | null;
    average_daily_cpau: number | null;
  };
  records: CpauRecord[];
  by_service: SyntheticServiceBreakdown[];
  by_region: SyntheticRegionBreakdown[];
}

export interface ProviderCostRecord {
  source_provider: string;
  provider_name: string;
  billing_currency: string;
  total_billed_cost: number | null;
  total_effective_cost: number | null;
  total_list_cost: number | null;
  billing_record_count: number;
  billing_account_count: number;
  service_count: number;
}

export interface ProviderChargeCategoryRecord {
  source_provider: string;
  charge_category: string;
  record_count: number;
  total_billed_cost: number | null;
  total_effective_cost: number | null;
  total_list_cost: number | null;
}

export interface AwsServiceDetailRecord {
  service_name: string;
  service_category: string;
  billing_currency: string;
  total_billed_cost: number | null;
  total_effective_cost: number | null;
  total_list_cost: number | null;
  billing_record_count: number;
}

export interface ProvidersResponse {
  records: ProviderCostRecord[];
  charge_categories: ProviderChargeCategoryRecord[];
  aws_services: AwsServiceDetailRecord[];
  azure_services: AwsServiceDetailRecord[];
}

export interface ServiceCostRecord {
  source_provider: string;
  provider_name: string;
  billing_currency: string;
  service_category: string;
  service_name: string;
  total_billed_cost: number | null;
  total_effective_cost: number | null;
  total_list_cost: number | null;
  billing_record_count: number;
  billing_account_count: number;
  resource_count: number;
}

export interface ServicesResponse {
  filters: {
    providers: string[];
    categories: string[];
  };
  records: ServiceCostRecord[];
}

export interface AccountCostRecord {
  source_provider: string;
  provider_name: string;
  billing_account_id: string;
  sub_account_id: string;
  billing_currency: string;
  total_billed_cost: number | null;
  total_effective_cost: number | null;
  total_list_cost: number | null;
  billing_record_count: number;
  service_count: number;
  resource_count: number;
}

export interface AccountsResponse {
  records: AccountCostRecord[];
}

export interface ChargeBreakdownResponse {
  charge_categories: Array<
    ProviderChargeCategoryRecord & { billing_currency: string }
  >;
  cost_centers: Array<{
    cost_center: string;
    billing_currency: string;
    record_count: number;
    total_effective_cost: number | null;
  }>;
  resource_groups: Array<{
    resource_group_name: string;
    billing_currency: string;
    record_count: number;
    total_effective_cost: number | null;
  }>;
}

export interface CloudCostAnomalyRecord {
  date: string;
  billing_currency: string;
  actual_value: number | null;
  billing_record_count: number;
  baseline_mean: number | null;
  baseline_stddev: number | null;
  z_score: number | null;
  pct_deviation: number | null;
  is_outlier: boolean;
}

export interface CpauAnomalyRecord {
  date: string;
  actual_value: number | null;
  total_cost: number | null;
  daily_active_users: number;
  baseline_mean: number | null;
  baseline_stddev: number | null;
  z_score: number | null;
  pct_deviation: number | null;
  is_outlier: boolean;
}

export interface AnomaliesResponse {
  cloud_cost_anomalies: CloudCostAnomalyRecord[];
  cpau_anomalies: CpauAnomalyRecord[];
}
