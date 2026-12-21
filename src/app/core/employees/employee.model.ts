export type EmployeeStatus = 'active' | 'on-leave' | 'inactive';

export interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  department: string;
  jobTitle: string;
  hireDate: string; // ISO date, YYYY-MM-DD
  status: EmployeeStatus;
}

/** An employee's fields without the id, as submitted by the form. */
export type EmployeeDraft = Omit<Employee, 'id'>;
