import { Injectable } from '@angular/core';
import { defer, Observable, of, throwError } from 'rxjs';
import { EMPLOYEE_SEED } from './employee-seed';
import { DuplicateEmailError, EmployeeNotFoundError } from './employee-errors';
import { Employee, EmployeeDraft } from './employee.model';
import { EmployeeService } from './employee.service';

@Injectable()
export class InMemoryEmployeeService extends EmployeeService {
  // Working copy of the seed for the life of the page (DATA-03: lost on reload, never stored).
  private readonly employees: Employee[] = EMPLOYEE_SEED.map((e) => ({ ...e }));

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
      const id = this.employees.reduce((max, e) => Math.max(max, e.id), 0) + 1;
      const created: Employee = { ...draft, id };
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
      const updated: Employee = { ...draft, id };
      this.employees[index] = updated;
      return of({ ...updated });
    });
  }

  private hasEmail(email: string, exceptId?: number): boolean {
    const wanted = email.trim().toLowerCase();
    return this.employees.some((e) => e.id !== exceptId && e.email.trim().toLowerCase() === wanted);
  }
}
