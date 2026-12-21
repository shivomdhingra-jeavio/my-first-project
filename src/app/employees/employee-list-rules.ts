import { Employee, EmployeeStatus } from '../core/employees/employee.model';

export type EmployeeSortOption = 'name-asc' | 'name-desc' | 'hire-date-desc' | 'hire-date-asc';
export type EmployeeSortColumn = 'name' | 'hireDate';
export interface EmployeeSortState {
  active: EmployeeSortColumn;
  direction: 'asc' | 'desc';
}
/** `null` for department or status means "All". */
export interface EmployeeListFilter {
  search: string;
  department: string | null;
  status: EmployeeStatus | null;
}

export const SEARCH_DEBOUNCE_MS = 300;
export const DEFAULT_PAGE_SIZE = 5;
export const PAGE_SIZE_OPTIONS: readonly number[] = [5, 10, 20];
export const DEFAULT_SORT_OPTION: EmployeeSortOption = 'name-asc';
export const EMPLOYEE_SORT_OPTIONS: readonly { value: EmployeeSortOption; label: string }[] = [
  { value: 'name-asc', label: 'Name A–Z' },
  { value: 'name-desc', label: 'Name Z–A' },
  { value: 'hire-date-desc', label: 'Newest hires' },
  { value: 'hire-date-asc', label: 'Oldest hires' },
];
export const EMPLOYEE_STATUSES: readonly EmployeeStatus[] = ['active', 'on-leave', 'inactive'];

const STATUS_LABELS: Record<EmployeeStatus, string> = {
  active: 'Active',
  'on-leave': 'On leave',
  inactive: 'Inactive',
};

const SORT_STATES: Record<EmployeeSortOption, EmployeeSortState> = {
  'name-asc': { active: 'name', direction: 'asc' },
  'name-desc': { active: 'name', direction: 'desc' },
  'hire-date-desc': { active: 'hireDate', direction: 'desc' },
  'hire-date-asc': { active: 'hireDate', direction: 'asc' },
};

export function fullName(employee: Employee): string {
  return `${employee.firstName} ${employee.lastName}`;
}

export function matchesEmployeeFilter(employee: Employee, filter: EmployeeListFilter): boolean {
  const search = filter.search.trim().toLowerCase();
  const matchesSearch =
    search === '' ||
    fullName(employee).toLowerCase().includes(search) ||
    employee.email.toLowerCase().includes(search);
  const matchesDepartment = filter.department === null || employee.department === filter.department;
  const matchesStatus = filter.status === null || employee.status === filter.status;
  return matchesSearch && matchesDepartment && matchesStatus;
}

export function sortEmployees(
  employees: readonly Employee[],
  option: EmployeeSortOption,
): Employee[] {
  const byName = option === 'name-asc' || option === 'name-desc';
  const reversed = option === 'name-desc' || option === 'hire-date-desc';
  return [...employees].sort((a, b) => {
    const primary = byName
      ? fullName(a).localeCompare(fullName(b), undefined, { sensitivity: 'base' })
      : a.hireDate.localeCompare(b.hireDate);
    if (primary !== 0) {
      return reversed ? -primary : primary;
    }
    return a.id - b.id;
  });
}

export function sortStateFor(option: EmployeeSortOption): EmployeeSortState {
  return SORT_STATES[option];
}

export function sortOptionFor(active: string, direction: string): EmployeeSortOption {
  const match = EMPLOYEE_SORT_OPTIONS.find((o) => {
    const state = SORT_STATES[o.value];
    return state.active === active && state.direction === direction;
  });
  return match ? match.value : DEFAULT_SORT_OPTION;
}

export function listDepartments(employees: readonly Employee[]): string[] {
  return [...new Set(employees.map((e) => e.department))].sort((a, b) => a.localeCompare(b));
}

export function statusLabel(status: EmployeeStatus): string {
  return STATUS_LABELS[status];
}

export function resultCountMessage(count: number): string {
  if (count === 0) {
    return 'No employees found';
  }
  return count === 1 ? '1 employee found' : `${count} employees found`;
}

/** The id from navigation state shaped { savedEmployeeId: <positive whole number> }, else null. */
export function savedEmployeeIdFrom(state: unknown): number | null {
  if (typeof state !== 'object' || state === null) {
    return null;
  }
  const id = (state as { savedEmployeeId?: unknown }).savedEmployeeId;
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0 ? id : null;
}

/** Zero-based page of the employee in the default order (Name A–Z) for the page size, or null when absent. */
export function pageIndexOfEmployee(
  employees: readonly Employee[],
  employeeId: number,
  pageSize: number,
): number | null {
  const index = sortEmployees(employees, DEFAULT_SORT_OPTION).findIndex((e) => e.id === employeeId);
  return index === -1 ? null : Math.floor(index / pageSize);
}
