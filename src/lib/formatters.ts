import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';

/**
 * Format paise (integer minor unit) to Indian Rupees string.
 * Example: 100000 paise -> ₹1,000.00
 */
export function formatPaise(paise: number | null | undefined, showDecimals = true): string {
  if (paise === null || paise === undefined || isNaN(paise)) {
    return '—';
  }

  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees);
}

/**
 * Format compact paise for KPI cards.
 * Example: 15000000 paise -> ₹1.5L
 */
export function formatPaiseCompact(paise: number | null | undefined): string {
  if (paise === null || paise === undefined || isNaN(paise)) {
    return '—';
  }

  const rupees = paise / 100;
  if (rupees >= 10000000) {
    return `₹${(rupees / 10000000).toFixed(2)} Cr`;
  }
  if (rupees >= 100000) {
    return `₹${(rupees / 100000).toFixed(2)} L`;
  }
  if (rupees >= 1000) {
    return `₹${(rupees / 1000).toFixed(1)} K`;
  }
  return formatPaise(paise, false);
}

/**
 * Format number with Indian numbering grouping (e.g. 1,00,000).
 */
export function formatNumber(num: number | null | undefined): string {
  if (num === null || num === undefined || isNaN(num)) {
    return '—';
  }
  return new Intl.NumberFormat('en-IN').format(num);
}

/**
 * Format percentage.
 */
export function formatPercent(rate: number | null | undefined): string {
  if (rate === null || rate === undefined || isNaN(rate)) {
    return '0%';
  }
  return `${(rate * 100).toFixed(1)}%`;
}

/**
 * Safe date formatter.
 */
export function formatDate(
  dateInput: string | Date | null | undefined,
  formatPattern = 'dd MMM yyyy',
): string {
  if (!dateInput) return '—';
  try {
    const d = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
    if (!isValid(d)) return '—';
    return format(d, formatPattern);
  } catch {
    return '—';
  }
}

/**
 * Safe date & time formatter.
 */
export function formatDateTime(
  dateInput: string | Date | null | undefined,
  formatPattern = 'dd MMM yyyy, hh:mm a',
): string {
  return formatDate(dateInput, formatPattern);
}

/**
 * Relative time from now (e.g., "5 minutes ago").
 */
export function formatRelativeTime(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return '—';
  try {
    const d = typeof dateInput === 'string' ? parseISO(dateInput) : dateInput;
    if (!isValid(d)) return '—';
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return '—';
  }
}

