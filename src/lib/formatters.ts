import { format, parseISO } from 'date-fns';

/**
 * Formats a number to Indian Rupee currency format (e.g. ₹1,25,000.00).
 */
export function formatINR(amount: number, showSign = false): string {
  if (isNaN(amount) || amount === null || amount === undefined) return '₹0.00';

  const sign = amount > 0 && showSign ? '+' : '';
  const isNegative = amount < 0;
  const absAmount = Math.abs(amount);

  // Format with en-IN locale
  const formatted = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(absAmount);

  return `${isNegative ? '-' : sign}${formatted}`;
}

/**
 * Formats large amounts compactly in Lakhs (L) and Crores (Cr)
 */
export function formatCompactINR(amount: number): string {
  if (isNaN(amount)) return '₹0';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (abs >= 10000000) {
    return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
  }
  if (abs >= 100000) {
    return `${sign}₹${(abs / 100000).toFixed(2)} L`;
  }
  return formatINR(amount);
}

/**
 * Formats date to Indian Standard DD/MM/YYYY
 */
export function formatDate(dateString?: string | null): string {
  if (!dateString) return '-';
  try {
    const d = typeof dateString === 'string' && dateString.includes('T') ? parseISO(dateString) : new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return format(d, 'dd/MM/yyyy');
  } catch {
    return dateString || '-';
  }
}

/**
 * Formats date and time to DD/MM/YYYY HH:mm
 */
export function formatDateTime(dateString?: string | null): string {
  if (!dateString) return '-';
  try {
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return format(d, 'dd/MM/yyyy HH:mm');
  } catch {
    return dateString || '-';
  }
}

/**
 * Formats percentage with sign
 */
export function formatPercentage(val: number, decimals = 2): string {
  if (isNaN(val)) return '0.00%';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(decimals)}%`;
}

