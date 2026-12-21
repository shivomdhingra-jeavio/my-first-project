import { EmployeeDraft, EmployeeStatus } from '../core/employees/employee.model';

export const EMPLOYEE_DEPARTMENTS: readonly string[] = [
  'Engineering',
  'Finance',
  'People',
  'Sales',
];
export const FIRST_NAME_MAX_LENGTH = 50;
export const LAST_NAME_MAX_LENGTH = 50;
export const JOB_TITLE_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 254;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ID_PATTERN = /^[1-9]\d*$/;

export interface EmployeeFormValue {
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  jobTitle: string;
  hireDate: Date;
  status: EmployeeStatus;
}

/** null, undefined, '' or only whitespace. */
export function isBlank(value: string | null | undefined): boolean {
  return value === null || value === undefined || value.trim() === '';
}

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

/** 'YYYY-MM-DD' from the LOCAL date parts (toISOString would shift to UTC). */
export function toIsoDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Local midnight of that day. */
export function fromIsoDate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function toEmployeeDraft(value: EmployeeFormValue): EmployeeDraft {
  return {
    firstName: value.firstName.trim(),
    lastName: value.lastName.trim(),
    email: value.email.trim(),
    department: value.department,
    jobTitle: value.jobTitle.trim(),
    hireDate: toIsoDate(value.hireDate),
    status: value.status,
  };
}

/** A positive whole number written as plain digits, else null. */
export function parseEmployeeId(param: string | null): number | null {
  if (param === null || !ID_PATTERN.test(param)) {
    return null;
  }
  const id = Number(param);
  return Number.isSafeInteger(id) ? id : null;
}
