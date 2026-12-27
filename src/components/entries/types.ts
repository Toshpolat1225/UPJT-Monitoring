import { type DailyEntry, type Department, type FuelType, type Section, type Vehicle } from '../../types';

export interface EntryRow extends DailyEntry {
  department?: (Pick<Department, 'name_uz' | 'code'> & { company?: { short_name: string } | null }) | null;
  section?: Pick<Section, 'name_uz' | 'name_uz'> | null;
  vehicle?: Pick<Vehicle, 'code' | 'name_uz' | 'name_uz' | 'allowed_fuel_type_ids'> | null;
  fuel_type?: Pick<FuelType, 'name_uz' | 'name_uz' | 'unit'> | null;
}

export interface FormState {
  id?: string;
  entry_date: string;
  department_id: string;
  section_id: string;
  vehicle_id: string;
  fuel_type_id: string;
  opening_balance: string;
  received_azs: string;
  transfer_in: string;
  transfer_out: string;
  consumption: string;
  closing_balance: string;
}

export type SortKey = keyof DailyEntry | 'company' | 'vehicle_name' | 'department_name' | 'section_name' | 'fuel_name';
