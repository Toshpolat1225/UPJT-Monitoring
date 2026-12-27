import { localDate } from '../../lib/date';
import { type FormState } from './types';

export const todayStr = (): string => localDate();

export const monthsInRange = (from: string, to: string): Array<{ year: number; month: number }> => {
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  const result: Array<{ year: number; month: number }> = [];
  for (const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1)); cursor <= end; cursor.setUTCMonth(cursor.getUTCMonth() + 1)) {
    result.push({ year: cursor.getUTCFullYear(), month: cursor.getUTCMonth() + 1 });
  }
  return result;
};

export const num = (v: string): number => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

export const fmtNum = (n: number | null | undefined): string =>
  n == null || !Number.isFinite(n) ? '—' : n.toLocaleString('uz-UZ', { maximumFractionDigits: 2 });

export const exportNumber = (n: number | null | undefined): number | string =>
  n == null || !Number.isFinite(n) ? '—' : n;

export const fmtPct = (n: number): string =>
  Number.isFinite(n) ? `${n.toLocaleString('uz-UZ', { maximumFractionDigits: 2 })}%` : '—';

export const normalizeFuelGroupName = (value?: string | null): string =>
  (value ?? '').toLocaleLowerCase('uz-UZ').replace(/[^a-z0-9]+/g, ' ').trim();

export const matchFuelSummaryGroup = (fuelName: string, fuelCode: string, groupName: 'STG' | 'Benzin' | 'Dizel') => {
  const normalized = normalizeFuelGroupName(`${fuelName} ${fuelCode}`);
  if (groupName === 'STG') return normalized.includes('stg');
  if (groupName === 'Benzin') return normalized.includes('benzin');
  if (groupName === 'Dizel') return normalized.includes('dizel');
  return false;
};

export const emptyForm = (): FormState => ({
  entry_date: todayStr(),
  department_id: '',
  section_id: '',
  vehicle_id: '',
  fuel_type_id: '',
  opening_balance: '',
  received_azs: '',
  transfer_in: '',
  transfer_out: '',
  consumption: '',
  closing_balance: '',
});
