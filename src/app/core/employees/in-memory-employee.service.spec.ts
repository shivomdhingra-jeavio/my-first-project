import { TestBed } from '@angular/core/testing';
import { firstValueFrom, Observable, toArray } from 'rxjs';
import { appConfig } from '../../app.config';
import { EMPLOYEE_SEED } from './employee-seed';
import { DuplicateEmailError, EmployeeNotFoundError } from './employee-errors';
import { EmployeeDraft } from './employee.model';
import { EmployeeService } from './employee.service';
import { InMemoryEmployeeService } from './in-memory-employee.service';

describe('InMemoryEmployeeService', () => {
  let service: EmployeeService;
  const emissions = (s: EmployeeService) => firstValueFrom(s.getAll().pipe(toArray()));
  const draft = (overrides: Partial<EmployeeDraft> = {}): EmployeeDraft => ({
    firstName: 'Zara',
    lastName: 'Young',
    email: 'zara.young@example.com',
    department: 'Finance',
    jobTitle: 'Accountant',
    hireDate: '2024-05-06',
    status: 'active',
    ...overrides,
  });
  const failure = (obs: Observable<unknown>) =>
    firstValueFrom(obs).then(
      () => null,
      (e) => e,
    );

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

  it('create returns the draft with id 9 and getAll then lists nine employees including it', async () => {
    const created = await firstValueFrom(service.create(draft()));
    expect(created.id).toBe(9);
    expect(created.email).toBe('zara.young@example.com');
    expect((await emissions(service))[0].length).toBe(9);
  });
  it('create gives each new employee the highest id plus one', async () => {
    const a = await firstValueFrom(service.create(draft()));
    const b = await firstValueFrom(service.create(draft({ email: 'other@example.com' })));
    expect([a.id, b.id]).toEqual([9, 10]);
  });
  it('create refuses a duplicate email (exact, different case, surrounding spaces) with DuplicateEmailError and changes nothing', async () => {
    for (const email of [
      'maya.patel@example.com',
      'MAYA.Patel@Example.com',
      '  maya.patel@example.com ',
    ]) {
      expect(await failure(service.create(draft({ email })))).toBeInstanceOf(DuplicateEmailError);
    }
    expect((await emissions(service))[0].length).toBe(8);
  });
  it('update replaces the record and getAll shows the new value', async () => {
    const updated = await firstValueFrom(
      service.update(1, draft({ jobTitle: 'Principal Engineer', email: 'maya.patel@example.com' })),
    );
    expect(updated.id).toBe(1);
    expect(updated.jobTitle).toBe('Principal Engineer');
    expect((await firstValueFrom(service.getById(1)))?.jobTitle).toBe('Principal Engineer');
    expect((await emissions(service))[0].find((e) => e.id === 1)?.jobTitle).toBe(
      'Principal Engineer',
    );
  });
  it("update allows the employee's own email, even in another case", async () => {
    const updated = await firstValueFrom(
      service.update(1, draft({ email: 'MAYA.PATEL@example.com' })),
    );
    expect(updated.email).toBe('MAYA.PATEL@example.com');
  });
  it("update refuses another employee's email with DuplicateEmailError and changes nothing", async () => {
    expect(
      await failure(service.update(1, draft({ email: 'liam.chen@example.com' }))),
    ).toBeInstanceOf(DuplicateEmailError);
    expect((await firstValueFrom(service.getById(1)))?.email).toBe('maya.patel@example.com');
  });
  it('update of an unknown id errors with EmployeeNotFoundError', async () => {
    expect(await failure(service.update(99, draft()))).toBeInstanceOf(EmployeeNotFoundError);
  });
  it('getById returns a copy, or null when no employee has the id', async () => {
    const found = await firstValueFrom(service.getById(1));
    expect(found).toEqual(EMPLOYEE_SEED[0]);
    expect(found).not.toBe(EMPLOYEE_SEED[0]);
    expect(await firstValueFrom(service.getById(99))).toBeNull();
  });
  it('changing a returned or submitted object never changes the store', async () => {
    const input = draft();
    const created = await firstValueFrom(service.create(input));
    created.firstName = 'Changed';
    input.firstName = 'Changed too';
    expect((await firstValueFrom(service.getById(9)))?.firstName).toBe('Zara');
    const fetched = await firstValueFrom(service.getById(1));
    if (fetched) fetched.firstName = 'Changed';
    expect((await firstValueFrom(service.getById(1)))?.firstName).toBe(EMPLOYEE_SEED[0].firstName);
  });
  it('EMPLOYEE_SEED is unchanged after creates and updates', async () => {
    await firstValueFrom(service.create(draft()));
    await firstValueFrom(
      service.update(1, draft({ jobTitle: 'Changed', email: 'maya.patel@example.com' })),
    );
    expect(EMPLOYEE_SEED.length).toBe(8);
    expect(EMPLOYEE_SEED[0].jobTitle).toBe('Software Engineer');
  });
  it('getById, create and update each emit once and complete', async () => {
    expect((await firstValueFrom(service.getById(1).pipe(toArray()))).length).toBe(1);
    expect((await firstValueFrom(service.create(draft()).pipe(toArray()))).length).toBe(1);
    expect(
      (
        await firstValueFrom(
          service.update(1, draft({ email: 'maya.patel@example.com' })).pipe(toArray()),
        )
      ).length,
    ).toBe(1);
  });
  it('keeps only the seven employee fields', async () => {
    const extra = { ...draft(), note: 'private' } as EmployeeDraft;
    const created = await firstValueFrom(service.create(extra));
    expect(Object.keys(created).sort()).toEqual([
      'department',
      'email',
      'firstName',
      'hireDate',
      'id',
      'jobTitle',
      'lastName',
      'status',
    ]);
    const updated = await firstValueFrom(service.update(created.id, extra));
    expect('note' in updated).toBeFalse();
  });
  it('the error classes carry fixed messages and their own names', () => {
    expect(new DuplicateEmailError().message).toBe('Another employee already uses this email.');
    expect(new DuplicateEmailError().name).toBe('DuplicateEmailError');
    expect(new EmployeeNotFoundError().message).toBe('Employee not found.');
    expect(new EmployeeNotFoundError().name).toBe('EmployeeNotFoundError');
  });

  it('delete emits once and completes, and getAll then lists seven employees without id 8', async () => {
    expect(await firstValueFrom(service.delete(8).pipe(toArray()))).toEqual([undefined]);
    const [employees] = await emissions(service);
    expect(employees.length).toBe(7);
    expect(employees.some((e) => e.id === 8)).toBeFalse();
  });
  it('delete of an unknown id errors with EmployeeNotFoundError and changes nothing', async () => {
    expect(await failure(service.delete(99))).toBeInstanceOf(EmployeeNotFoundError);
    expect((await emissions(service))[0].length).toBe(8);
  });
  it('deleting the same id twice errors the second time', async () => {
    await firstValueFrom(service.delete(3));
    expect(await failure(service.delete(3))).toBeInstanceOf(EmployeeNotFoundError);
    expect((await emissions(service))[0].length).toBe(7);
  });
  it('after a delete, getById returns null and update errors with EmployeeNotFoundError', async () => {
    await firstValueFrom(service.delete(1));
    expect(await firstValueFrom(service.getById(1))).toBeNull();
    expect(
      await failure(service.update(1, draft({ email: 'maya.patel@example.com' }))),
    ).toBeInstanceOf(EmployeeNotFoundError);
  });
  it('never reuses an id: after deleting the newest employee, create gives 9, then 10 after deleting 9', async () => {
    await firstValueFrom(service.delete(8));
    expect((await firstValueFrom(service.create(draft()))).id).toBe(9);
    await firstValueFrom(service.delete(9));
    const next = await firstValueFrom(service.create(draft({ email: 'other@example.com' })));
    expect(next.id).toBe(10);
  });
  it('delete does nothing until subscribed', async () => {
    service.delete(1);
    expect((await emissions(service))[0].length).toBe(8);
  });
  it('EMPLOYEE_SEED is unchanged after a delete', async () => {
    await firstValueFrom(service.delete(8));
    expect(EMPLOYEE_SEED.length).toBe(8);
    expect(EMPLOYEE_SEED[7].id).toBe(8);
  });
});
