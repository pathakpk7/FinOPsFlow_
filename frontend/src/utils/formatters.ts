/**
 * Formats monetary values with exact precision for sub-cent non-zero numbers so
 * tiny non-zero costs (e.g. AWS micro-usage or credit offsets) are NEVER rounded to $0.00.
 * Only uses currency symbols when an explicit ISO currency code is returned by the API.
 */
export function formatCurrency(
  value: number | null | undefined,
  currency: string | null | undefined,
  maximumFractionDigits?: number
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Unavailable';
  }

  const absVal = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  const prefix = currency === 'USD' ? '$' : '';
  const suffix = currency && currency !== 'USD' ? ` ${currency}` : '';

  // Exact zero
  if (absVal === 0) {
    const zeroDigits =
      maximumFractionDigits !== undefined
        ? Math.max(0, Math.min(20, maximumFractionDigits))
        : 2;
    if (currency) {
      try {
        return new Intl.NumberFormat('en-US', {
          style: 'currency',
          currency,
          minimumFractionDigits: Math.min(2, zeroDigits),
          maximumFractionDigits: zeroDigits,
        }).format(0);
      } catch {
        return `0.${'0'.repeat(Math.min(2, zeroDigits))} ${currency}`;
      }
    }
    return '0.00 units';
  }

  // Non-zero sub-cent amounts: preserve exact significant decimals, never round to $0.00
  if (absVal < 0.01 && maximumFractionDigits === undefined) {
    let fixed: string;
    if (absVal >= 1e-4) {
      fixed = absVal.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
    } else if (absVal >= 1e-8) {
      fixed = absVal.toFixed(10).replace(/0+$/, '').replace(/\.$/, '');
    } else if (absVal >= 1e-12) {
      fixed = absVal.toFixed(11).replace(/0+$/, '').replace(/\.$/, '');
    } else {
      fixed = absVal.toExponential(4);
    }
    if (currency) {
      return `${sign}${prefix}${fixed}${suffix}`;
    }
    return `${sign}${fixed} units`;
  }

  const maxDigits =
    maximumFractionDigits !== undefined
      ? Math.max(0, Math.min(20, maximumFractionDigits))
      : 2;
  const minDigits = Math.min(2, maxDigits);

  if (currency) {
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
        minimumFractionDigits: minDigits,
        maximumFractionDigits: maxDigits,
      }).format(value);
    } catch {
      return `${value.toLocaleString('en-US', {
        minimumFractionDigits: minDigits,
        maximumFractionDigits: maxDigits,
      })} ${currency}`;
    }
  }

  return `${value.toLocaleString('en-US', {
    minimumFractionDigits: minDigits,
    maximumFractionDigits: maxDigits,
  })} units`;
}

export function formatCompactCurrency(
  value: number | null | undefined,
  currency: string | null | undefined
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Unavailable';
  }
  const absVal = Math.abs(value);
  const symbol = currency === 'USD' ? '$' : '';
  const suffix = currency && currency !== 'USD' ? ` ${currency}` : '';

  if (absVal >= 1_000_000) {
    return `${value < 0 ? '-' : ''}${symbol}${(absVal / 1_000_000).toFixed(1)}M${suffix}`;
  }
  if (absVal >= 1_000) {
    return `${value < 0 ? '-' : ''}${symbol}${(absVal / 1_000).toFixed(1)}k${suffix}`;
  }
  if (absVal > 0 && absVal < 1e-5) {
    return `${value < 0 ? '-' : ''}${symbol}${absVal.toExponential(1)}${suffix}`;
  }
  if (absVal > 0 && absVal < 0.01) {
    return formatCurrency(value, currency);
  }
  return formatCurrency(value, currency, absVal > 0 && absVal < 10 ? 2 : 0);
}

export function formatUnspecifiedCost(
  value: number | null | undefined,
  fractionDigits = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Unavailable';
  }
  return value.toLocaleString('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

export function formatCpau(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Unavailable';
  }
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  });
}

export function formatInteger(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Unavailable';
  }
  return Math.round(value).toLocaleString('en-US');
}

export function formatDecimal(
  value: number | null | undefined,
  fractionDigits = 2
): string {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return 'Unavailable';
  }
  return value.toLocaleString('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  });
}

export function formatShortDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatFullDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const date = new Date(Date.UTC(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2])));
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatAccountShortLabel(
  provider: string,
  subAccountId: string
): string {
  if (!subAccountId) return provider;
  if (subAccountId.length <= 14) {
    return `${provider} · ${subAccountId}`;
  }
  return `${provider} · …${subAccountId.slice(-8)}`;
}
