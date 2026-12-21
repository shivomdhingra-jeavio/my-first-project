import { TestBed } from '@angular/core/testing';
import { firstValueFrom, toArray } from 'rxjs';
import { appConfig } from '../../app.config';
import { EMPLOYEE_SEED } from './employee-seed';
import { EmployeeService } from './employee.service';
import { InMemoryEmployeeService } from './in-memory-employee.service';

describe('InMemoryEmployeeService', () => {
  let service: EmployeeService;
  const emissions = (s: EmployeeService) => firstValueFrom(s.getAll().pipe(toArray()));

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: appConfig.providers });
    service = TestBed.inject(EmployeeService);
  });

  it('provides InMemoryEmployeeService for the EmployeeService token', () => {
    expect(service instanceof InMemoryEmployeeService).toBeTrue();
  });
  it('getAll emits exactly the seed list once, then completes', async () => {
    expect(await emissions(service)).toEqual([[...EMPLOYEE_SEED]]);
  });
  it('does not let a caller change the seed', async () => {
    const [first] = await emissions(service);
    first.push({ ...first[0], id: 99 });
    first[0].firstName = 'Changed';
    expect(await emissions(service)).toEqual([[...EMPLOYEE_SEED]]);
  });
  it('gives every subscriber the full list', async () => {
    const [a, b] = await Promise.all([emissions(service), emissions(service)]);
    expect(a[0].length).toBe(8);
    expect(b[0].length).toBe(8);
  });
});
