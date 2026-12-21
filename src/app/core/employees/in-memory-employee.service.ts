import { Injectable } from '@angular/core';
import { defer, Observable, of } from 'rxjs';
import { EMPLOYEE_SEED } from './employee-seed';
import { Employee } from './employee.model';
import { EmployeeService } from './employee.service';

@Injectable()
export class InMemoryEmployeeService extends EmployeeService {
  getAll(): Observable<Employee[]> {
    // A fresh array of copied objects per subscription, so callers can never change the seed.
    return defer(() => of(EMPLOYEE_SEED.map((e) => ({ ...e }))));
  }
}
