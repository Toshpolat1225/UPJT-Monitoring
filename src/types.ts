export type AppRole = 'admin' | 'gsm' | 'operator' | 'master' | 'management';

export type FuelUnit = 'litr' | 'm3';

export interface Company {
  id: string;
  short_name: string;
  full_name: string;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  ad_login: string | null;
  has_password: boolean;
  department_id: string | null;
  company_id: string | null;
  roles: AppRole[];
  is_active: boolean;
  is_superuser: boolean;
  created_at: string;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  name_uz: string;
  is_total: boolean;
  company_id: string | null;
  created_at: string;
}

export interface Section {
  id: string;
  department_id: string;
  name: string;
  name_uz: string;
  created_at: string;
}

export interface FuelType {
  id: string;
  code: string;
  name: string;
  name_uz: string;
  unit: FuelUnit;
  created_at: string;
}

export interface Vehicle {
  id: string;
  code: string;
  name: string;
  name_uz: string;
  department_id: string;
  fuel_type_id: string;
  allowed_fuel_type_ids?: string[];
  created_at: string;
}

export interface MonthlyLimit {
  id: string;
  department_id: string;
  section_id: string | null;
  fuel_type_id: string;
  year: number;
  month: number;
  limit_value: number;
  created_at: string;
  updated_at: string;
}

export interface DailyEntry {
  id: string;
  entry_date: string;
  department_id: string;
  section_id: string | null;
  vehicle_id: string;
  fuel_type_id: string;
  opening_balance: number;
  received_azs: number;
  transfer_in: number;
  transfer_out: number;
  consumption: number;
  closing_balance: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: string;
  table_name: string;
  row_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
  user_name: string | null;
  user_roles: string[];
  user_department_id: string | null;
}

export interface DepartmentFuelMatrix {
  id: string;
  department_id: string;
  fuel_type_id: string;
  is_active: boolean;
  enabled?: boolean;
  created_at: string;
  updated_at: string;
}
