import { useMemo } from 'react';
import { useI18n } from '../../lib/i18n';
import { computeFuelTotals } from '../../lib/fuelTotals';
import { matchFuelSummaryGroup } from './format';
import { type EntryRow, type SortKey } from './types';
import { type useEntriesData } from './useEntriesData';
import { type useEntryFilters } from './useEntryFilters';

export function useEntryView(
  filters: ReturnType<typeof useEntryFilters>,
  data: ReturnType<typeof useEntriesData>,
) {
  const { t, ln } = useI18n();
  const {
    filterDateFrom, filterDateTo, filterDept, filterVehicle, filterCompany, filterSection, filterFuel,
    search, columnFilters, sortKey, sortAsc,
  } = filters;
  const { departments, sections, vehicles, fuelTypes, entries, limits } = data;

  // --------------------------------------------------------
  // Totals (computed from filtered entries only)
  // --------------------------------------------------------
  const displayedEntries = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    const numericKeys: SortKey[] = ['opening_balance', 'received_azs', 'transfer_in', 'transfer_out', 'consumption', 'closing_balance'];
    const value = (entry: EntryRow, key: SortKey): string | number => {
      if (key === 'company') return entry.department?.company?.short_name ?? '';
      if (key === 'vehicle_name') return entry.vehicle?.name_uz ?? '';
      if (key === 'department_name') return entry.department?.name_uz ?? '';
      if (key === 'section_name') return entry.section?.name_uz ?? '';
      if (key === 'fuel_name') return entry.fuel_type?.name_uz ?? '';
      return entry[key] ?? '';
    };

    const matchesColumnFilter = (entry: EntryRow, key: SortKey): boolean => {
      const filter = columnFilters[key]?.trim().toLocaleLowerCase('uz-UZ');
      if (!filter) return true;
      const entryValue = value(entry, key);
      if (numericKeys.includes(key)) {
        const numericValue = Number(entryValue);
        const range = filter.split('..').map(Number);
        if (range.length === 2 && range.every(Number.isFinite)) {
          return numericValue >= range[0] && numericValue <= range[1];
        }
        const exactValue = Number(filter);
        return Number.isFinite(exactValue) ? numericValue === exactValue : false;
      }
      return String(entryValue).toLocaleLowerCase('uz-UZ').includes(filter);
    };

    return entries.filter((e) => {
      const matchesDate = (!filterDateFrom || e.entry_date >= filterDateFrom) && (!filterDateTo || e.entry_date <= filterDateTo);
      const matchesDepartment = !filterDept || e.department_id === filterDept;
      const matchesVehicle = !filterVehicle || e.vehicle_id === filterVehicle;
      const matchesCompany = !filterCompany || (e.department?.company?.short_name ?? '').toLocaleLowerCase('uz-UZ').includes(filterCompany.toLocaleLowerCase('uz-UZ'));
      const matchesSection = !filterSection || e.section_id === filterSection;
      const matchesFuel = !filterFuel || e.fuel_type_id === filterFuel;
      const matchesSearch = !term || [
        e.entry_date,
        e.vehicle?.name_uz,
        e.vehicle?.code,
        e.department?.name_uz,
        e.department?.company?.short_name,
        e.section?.name_uz,
        e.fuel_type?.name_uz,
      ].some((v) => v?.toLocaleLowerCase('uz-UZ').includes(term));

      const matchesColumns = (Object.keys(columnFilters) as SortKey[]).every((key) => matchesColumnFilter(e, key));

      return matchesDate && matchesDepartment && matchesVehicle && matchesCompany && matchesSection && matchesFuel && matchesSearch && matchesColumns;
    }).sort((a, b) => {
      const av = value(a, sortKey); const bv = value(b, sortKey);
      const result = numericKeys.includes(sortKey)
        ? Number(av) - Number(bv)
        : String(av).localeCompare(String(bv), 'uz');
      return sortAsc ? result : -result;
    });
  }, [entries, filterDateFrom, filterDateTo, filterDept, filterVehicle, filterCompany, filterSection, filterFuel, search, columnFilters, sortKey, sortAsc]);

  const numericTotals = useMemo(() => displayedEntries.reduce((total, row) => ({
    opening_balance: total.opening_balance + (Number(row.opening_balance) || 0), received_azs: total.received_azs + (Number(row.received_azs) || 0),
    transfer_in: total.transfer_in + (Number(row.transfer_in) || 0), transfer_out: total.transfer_out + (Number(row.transfer_out) || 0),
    consumption: total.consumption + (Number(row.consumption) || 0), closing_balance: total.closing_balance + (Number(row.closing_balance) || 0),
  }), { opening_balance: 0, received_azs: 0, transfer_in: 0, transfer_out: 0, consumption: 0, closing_balance: 0 }), [displayedEntries]);
  const fuelNumericTotals = useMemo(() => {
    const totals = new Map<string, typeof numericTotals>();
    for (const row of displayedEntries) {
      const current = totals.get(row.fuel_type_id) ?? { opening_balance: 0, received_azs: 0, transfer_in: 0, transfer_out: 0, consumption: 0, closing_balance: 0 };
      current.opening_balance += Number(row.opening_balance) || 0;
      current.received_azs += Number(row.received_azs) || 0;
      current.transfer_in += Number(row.transfer_in) || 0;
      current.transfer_out += Number(row.transfer_out) || 0;
      current.consumption += Number(row.consumption) || 0;
      current.closing_balance += Number(row.closing_balance) || 0;
      totals.set(row.fuel_type_id, current);
    }
    return totals;
  }, [displayedEntries]);
  const fuelTotals = useMemo(
    () => computeFuelTotals(displayedEntries, fuelTypes, limits),
    [displayedEntries, fuelTypes, limits],
  );

  const summaryRows = useMemo(() => {
    const groupOrder: Array<'STG' | 'Benzin' | 'Dizel'> = ['STG', 'Benzin', 'Dizel'];
    const values = fuelTotals.perFuel.reduce<Record<string, { actual: number; limit: number }>>((acc, fuel) => {
      const fuelCode = fuelTypes.find((type) => type.id === fuel.fuelTypeId)?.code ?? '';
      const match = groupOrder.find((group) => matchFuelSummaryGroup(fuel.fuelName, fuelCode, group));
      const key = match ?? fuel.fuelName;
      const current = acc[key] ?? { actual: 0, limit: 0 };
      current.actual += fuel.actual;
      current.limit += fuel.limit;
      acc[key] = current;
      return acc;
    }, {});

    return groupOrder.map((group) => {
      const total = values[group] ?? { actual: 0, limit: 0 };
      return {
        fuelTypeId: group,
        fuelName: group,
        actual: total.actual,
        limit: total.limit,
        factPercentage: total.limit > 0 ? (total.actual / total.limit) * 100 : null,
        deviation: total.actual - total.limit,
        deviationPercentage: total.limit > 0 ? ((total.actual - total.limit) / total.limit) * 100 : null,
      };
    });
  }, [fuelTotals, fuelTypes]);

  // --------------------------------------------------------
  // Print
  // --------------------------------------------------------
  const activeFilters = useMemo(() => {
    const items: { label: string; value: string }[] = [];
    if (filterDateFrom) items.push({ label: t('dateFrom'), value: filterDateFrom });
    if (filterDateTo) items.push({ label: t('dateTo'), value: filterDateTo });
    if (filterDept) {
      const dept = departments.find((d) => d.id === filterDept);
      items.push({ label: t('department'), value: dept ? ln(dept) : filterDept });
    }
    if (filterCompany) items.push({ label: 'Kompaniya qisqa nomi', value: filterCompany });
    if (filterVehicle) {
      const veh = vehicles.find((v) => v.id === filterVehicle);
      items.push({ label: t('vehicle'), value: veh ? `${veh.code} — ${ln(veh)}` : filterVehicle });
    }
    if (filterSection) {
      const section = sections.find((s) => s.id === filterSection);
      items.push({ label: t('section'), value: section ? ln(section) : filterSection });
    }
    if (filterFuel) {
      const fuel = fuelTypes.find((f) => f.id === filterFuel);
      items.push({ label: t('fuelType'), value: fuel ? ln(fuel) : filterFuel });
    }
    const columnFilterLabels: Partial<Record<SortKey, string>> = {
      entry_date: t('date'),
      company: 'Kompaniya qisqa nomi',
      department_name: t('department'),
      section_name: t('section'),
      vehicle_name: t('vehicle'),
      fuel_name: t('fuelType'),
      opening_balance: t('opening'),
      received_azs: t('receivedAzs'),
      transfer_in: t('transferIn'),
      transfer_out: t('transferOut'),
      consumption: t('consumption'),
      closing_balance: t('closing'),
    };
    Object.entries(columnFilters).forEach(([key, value]) => {
      if (value) items.push({ label: `${columnFilterLabels[key as SortKey] ?? key} filter`, value });
    });
    return items;
  }, [filterDateFrom, filterDateTo, filterDept, filterCompany, filterVehicle, filterSection, filterFuel, columnFilters, departments, vehicles, sections, fuelTypes, t, ln]);

  return { displayedEntries, numericTotals, fuelNumericTotals, summaryRows, activeFilters };
}
