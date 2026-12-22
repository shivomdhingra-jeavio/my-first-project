import { Injectable } from '@angular/core';
import { defer, Observable, of, throwError } from 'rxjs';
import { EMPLOYEE_SEED } from './employee-seed';
import { DuplicateEmailError, EmployeeNotFoundError } from './employee-errors';
import { Employee, EmployeeDraft } from './employee.model';
import { EmployeeService } from './employee.service';

/** Keeps exactly the seven employee fields, whatever else the caller passed. */
function toEmployee(id: number, d: EmployeeDraft): Employee {
  return {
    id,
    firstName: d.firstName,
    lastName: d.lastName,
    email: d.email,
    department: d.department,
    jobTitle: d.jobTitle,
    hireDate: d.hireDate,
    status: d.status,
  };
}

@Injectable()
export class InMemoryEmployeeService extends EmployeeService {
  // Working copy of the seed for the life of the page (DATA-03: lost on reload, never stored).
  private readonly employees: Employee[] = EMPLOYEE_SEED.map((e) => ({ ...e }));
  // Never decreases, so a deleted employee's id is not given to someone new.
  private nextId = EMPLOYEE_SEED.reduce((max, e) => Math.max(max, e.id), 0) + 1;

  getAll(): Observable<Employee[]> {
    return defer(() => of(this.employees.map((e) => ({ ...e }))));
  }

  getById(id: number): Observable<Employee | null> {
    return defer(() => {
      const found = this.employees.find((e) => e.id === id);
      return of(found ? { ...found } : null);
    });
  }

  create(draft: EmployeeDraft): Observable<Employee> {
    return defer(() => {
      if (this.hasEmail(draft.email)) {
        return throwError(() => new DuplicateEmailError());
      }
      const id = this.nextId++;
      const created = toEmployee(id, draft);
      this.employees.push(created);
      return of({ ...created });
    });
  }

  update(id: number, draft: EmployeeDraft): Observable<Employee> {
    return defer(() => {
      const index = this.employees.findIndex((e) => e.id === id);
      if (index === -1) {
        return throwError(() => new EmployeeNotFoundError());
      }
      if (this.hasEmail(draft.email, id)) {
        return throwError(() => new DuplicateEmailError());
      }
      const updated = toEmployee(id, draft);
      this.employees[index] = updated;
      return of({ ...updated });
    });
  }

  delete(id: number): Observable<void> {
    return defer(() => {
      const index = this.employees.findIndex((e) => e.id === id);
      if (index === -1) {
        return throwError(() => new EmployeeNotFoundError());
      }
      this.employees.splice(index, 1);
      return of(undefined);
    });
  }

  private hasEmail(email: string, exceptId?: number): boolean {
    const wanted = email.trim().toLowerCase();
    return this.employees.some((e) => e.id !== exceptId && e.email.trim().toLowerCase() === wanted);
  }
}
