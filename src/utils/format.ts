// Display formatting only. Amounts come from the backend already calculated.

// The backend stores plain decimal amounts with no currency. ZAR is assumed here (fnb packages);
// change this one constant if that's wrong.
const CURRENCY = 'ZAR';
const LOCALE = 'en-ZA';

const money = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: CURRENCY });

export function formatMoney(amount: number | null | undefined): string {
  return amount == null ? '—' : money.format(amount);
}

// LocalDateTime arrives without a zone ("2026-12-14T09:30:00.123456"). JavaScript reads a
// zone-less date-time as local time, which matches a server running in the same zone.
// Fractions are cut to milliseconds because some engines reject 6 fractional digits.
export function parseServerDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value.replace(/(\.\d{3})\d+/, '$1'));
  return Number.isNaN(date.getTime()) ? null : date;
}

const dateTime = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium', timeStyle: 'short' });
const dateOnly = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'medium' });

export function formatDateTime(value: string | null | undefined): string {
  const date = parseServerDate(value);
  return date ? dateTime.format(date) : '—';
}

// LocalDate ("2026-12-14"): build it from parts so it isn't shifted by UTC parsing
export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return value;
  return dateOnly.format(new Date(y, m - 1, d));
}

// "OUT_FOR_DELIVERY" -> "Out for delivery"
export function statusLabel(status: string): string {
  const words = status.toLowerCase().split('_');
  return words.join(' ').replace(/^./, (c) => c.toUpperCase());
}

export function initials(name: string): string {
  return name
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toUpperCase())
    .join('');
}
