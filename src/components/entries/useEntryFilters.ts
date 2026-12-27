import { useState } from 'react';
import { localDate } from '../../lib/date';
import { todayStr } from './format';
import { type SortKey } from './types';

export function useEntryFilters() {
  // Filters
  const [filterDateFrom, setFilterDateFrom] = useState<string>(() => {
    const d = new Date();
    d.setDate(1);
    return localDate(d);
  });
  const [filterDateTo, setFilterDateTo] = useState<string>(todayStr());
  const [filterDept, setFilterDept] = useState<string>('');
  const [filterVehicle, setFilterVehicle] = useState<string>('');
  const [filterCompany, setFilterCompany] = useState<string>('');
  const [filterSection, setFilterSection] = useState<string>('');
  const [filterFuel, setFilterFuel] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [columnFilters, setColumnFilters] = useState<Partial<Record<SortKey, string>>>({});
  const [sortKey, setSortKey] = useState<SortKey>('entry_date');
  const [sortAsc, setSortAsc] = useState(false);

  const toggleSort = (key: SortKey) => { if (sortKey === key) setSortAsc((v) => !v); else { setSortKey(key); setSortAsc(true); } };

  return {
    filterDateFrom, setFilterDateFrom, filterDateTo, setFilterDateTo, filterDept, setFilterDept,
    filterVehicle, setFilterVehicle, filterCompany, setFilterCompany, filterSection, setFilterSection,
    filterFuel, setFilterFuel, search, setSearch, columnFilters, setColumnFilters, sortKey, sortAsc, toggleSort,
  };
}
