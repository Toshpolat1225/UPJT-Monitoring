import { type FuelUnit } from '../../types';

export type TabKey = 'companies' | 'departments' | 'sections' | 'vehicles' | 'fuel_types' | 'fuel_matrix';

export interface DepartmentForm {
  code: string;
  name_uz: string;
  is_total: boolean;
  company_id: string;
}
export interface CompanyForm {
  short_name: string;
  full_name: string;
}
export interface SectionForm {
  department_id: string;
  name_uz: string;
}
export interface VehicleForm {
  code: string;
  name_uz: string;
  department_id: string;
  fuel_type_id: string;
}
export interface FuelTypeForm {
  code: string;
  name_uz: string;
  unit: FuelUnit;
}

export const EMPTY_DEPARTMENT_FORM: DepartmentForm = {
  code: '',
  name_uz: '',
  is_total: false,
  company_id: '',
};
export const EMPTY_COMPANY_FORM: CompanyForm = {
  short_name: '',
  full_name: '',
};
export const EMPTY_SECTION_FORM: SectionForm = {
  department_id: '',
  name_uz: '',
};
export const EMPTY_VEHICLE_FORM: VehicleForm = {
  code: '',
  name_uz: '',
  department_id: '',
  fuel_type_id: '',
};
export const EMPTY_FUEL_TYPE_FORM: FuelTypeForm = {
  code: '',
  name_uz: '',
  unit: 'litr',
};

export const FUEL_UNITS: FuelUnit[] = ['litr', 'm3'];
