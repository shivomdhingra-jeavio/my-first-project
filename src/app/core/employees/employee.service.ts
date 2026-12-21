import { Observable } from 'rxjs';
import { Employee } from './employee.model';

/** DI contract for employee data. Emits all employees once, then completes. */
export abstract class EmployeeService {
  abstract getAll(): Observable<Employee[]>;
}
