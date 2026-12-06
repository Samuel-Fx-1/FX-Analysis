const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const priceFormatters = new Map<number, Intl.NumberFormat>();

function formatterFor(precision: number): Intl.NumberFormat {
  const digits = Math.max(0, Math.min(Math.trunc(precision), 8));
  const existing = priceFormatters.get(digits);
  if (existing) return existing;

  const formatter = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  priceFormatters.set(digits, formatter);
  return formatter;
}

export function formatPrice(price: number, precision: number): string {
  if (!Number.isFinite(price)) return '—';
  return formatterFor(precision).format(price);
}

export function formatPercent(percent: number): string {
  if (!Number.isFinite(percent)) return '—';
  const sign = percent > 0 ? '+' : percent < 0 ? '-' : '';
  return `${sign}${Math.abs(percent).toFixed(2)}%`;
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** "14:32 UTC" */
export function formatQuoteTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'time unavailable';
  return `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`;
}

/** "25 Jun 2025 14:32 UTC" */
export function formatAsOf(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'unknown time';
  const day = pad(date.getUTCDate());
  const month = MONTHS[date.getUTCMonth()];
  return `${day} ${month} ${date.getUTCFullYear()} ${formatQuoteTime(iso)}`;
}
