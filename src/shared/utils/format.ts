import { format, formatDistanceToNow, parseISO } from 'date-fns';

export function formatCurrencyFromMinor(amountMinor: number, currency = 'INR') {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export function toMinorUnits(amountMajor: number) {
  return Math.round(amountMajor * 100);
}

export function toMajorUnits(amountMinor: number) {
  return amountMinor / 100;
}

export function formatDate(value: string, pattern = 'dd MMM yyyy') {
  return format(parseISO(value), pattern);
}

export function formatRelativeDate(value: string) {
  return formatDistanceToNow(parseISO(value), { addSuffix: true });
}

export function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}
