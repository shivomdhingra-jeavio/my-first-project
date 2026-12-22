import { Observable } from 'rxjs';
import { Employee, EmployeeDraft } from './employee.model';

/**
 * DI contract for employee data. Every method emits once, then completes, and emits copies.
 * A rejected create, update or delete changes nothing.
 */
export abstract class EmployeeService {
  /** All employees, in the service's working list. */
  abstract getAll(): Observable<Employee[]>;
  /** The employee with this id, or null when none has it. */
  abstract getById(id: number): Observable<Employee | null>;
  /** Adds an employee with the next id. Errors with DuplicateEmailError when another employee has the email. */
  abstract create(draft: EmployeeDraft): Observable<Employee>;
  /** Replaces an employee's fields. Errors with EmployeeNotFoundError (unknown id) or DuplicateEmailError. */
  abstract update(id: number, draft: EmployeeDraft): Observable<Employee>;
  /** Removes the employee; emits once, then completes. Errors with EmployeeNotFoundError (unknown id); then nothing changes. */
  abstract delete(id: number): Observable<void>;
}
