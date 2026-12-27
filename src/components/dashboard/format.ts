import { LIMIT_OVER_PCT, LIMIT_WARN_PCT } from '../../lib/config';

/** Percentage of fact vs limit; 0 if limit <= 0. */
export const safePct = (fact: number, lim: number): number => (lim > 0 ? (fact / lim) * 100 : 0);
export const ceilPct = (fact: number, lim: number): number => (lim > 0 ? Math.ceil((fact / lim) * 100) : 0);

/** Format a number with Uzbek grouping (rounded). */
export const fmt = (n: number): string => (Number.isFinite(n) ? Math.round(n).toLocaleString('uz-UZ') : '0');

/** Format a percentage, or em-dash if not finite / non-positive. */
export const fmtPct = (n: number): string => (Number.isFinite(n) && n > 0 ? `${Math.round(n)}%` : '—');

/** Number of days in a given (year, month) where month is 0-indexed. */
export const daysInMonth = (year: number, month: number): number => new Date(year, month + 1, 0).getDate();

/** YYYY-MM-DD for a (year, month, day). */
export const dateStr = (year: number, month: number, day: number): string => {
  const d = String(day).padStart(2, '0');
  const m = String(month + 1).padStart(2, '0');
  return `${year}-${m}-${d}`;
};

export const currentMonthEndStr = (): string => {
  const now = new Date();
  return dateStr(now.getFullYear(), now.getMonth(), daysInMonth(now.getFullYear(), now.getMonth()));
};

export const todayStr = (): string => {
  const now = new Date();
  return dateStr(now.getFullYear(), now.getMonth(), now.getDate());
};

export const selectCls =
  'rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground outline-none transition focus:ring-2 focus:ring-ring';

export const devCls = (dev: number): string => {
  if (dev > 0) return 'text-destructive';
  if (dev < 0) return 'text-emerald-600';
  return 'text-muted-foreground';
};

export const pctCls = (pct: number): string => {
  if (pct >= LIMIT_OVER_PCT) return 'text-destructive';
  if (pct >= LIMIT_WARN_PCT) return 'text-orange-600';
  return 'text-foreground';
};
