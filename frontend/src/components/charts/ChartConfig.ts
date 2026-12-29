export const CHART_COLORS = {
  sky: '#38bdf8',
  indigo: '#6366f1',
  emerald: '#10b981',
  amber: '#f59e0b',
  slate: '#64748b',
};

export const PROVIDER_PALETTE = ['#38bdf8', '#f59e0b', '#6366f1', '#10b981'];

export function getProviderColor(label: string, fallbackIndex = 0): string {
  const lower = label.toLowerCase();
  if (lower.includes('azure') || lower.includes('microsoft')) return CHART_COLORS.sky;
  if (lower.includes('aws')) return CHART_COLORS.amber;
  return PROVIDER_PALETTE[fallbackIndex % PROVIDER_PALETTE.length];
}
