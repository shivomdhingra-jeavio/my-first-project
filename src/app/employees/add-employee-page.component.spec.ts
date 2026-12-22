/* eslint-disable @typescript-eslint/no-non-null-assertion -- test helpers assert elements exist */
import { ComponentFixture, fakeAsync, flush, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { DuplicateEmailError } from '../core/employees/employee-errors';
import { Employee, EmployeeDraft } from '../core/employees/employee.model';
import { EmployeeService } from '../core/employees/employee.service';
import { AddEmployeePageComponent } from './add-employee-page.component';
import { EmployeeFormComponent } from './employee-form.component';

const values = {
  firstName: 'Zara',
  lastName: 'Young',
  email: 'zara.young@example.com',
  department: 'Finance',
  jobTitle: 'Accountant',
  hireDate: new Date(2024, 4, 6) as Date | null,
  status: 'active' as const,
};

describe('AddEmployeePageComponent', () => {
  let fixture: ComponentFixture<AddEmployeePageComponent>;
  let el: HTMLElement;
  let navigate: jasmine.Spy;
  let create: jasmine.Spy;

  function setup(result: () => Observable<Employee>): void {
    create = jasmine.createSpy('create').and.callFake(() => result());
    TestBed.configureTestingModule({
      imports: [AddEmployeePageComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: EmployeeService, useValue: { create, delete: jasmine.createSpy('delete') } },
      ],
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(AddEmployeePageComponent);
    el = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
  }
  const form = () =>
    fixture.debugElement.query(By.directive(EmployeeFormComponent)).componentInstance
      .form as EmployeeFormComponent['form'];
  const clickSave = () => {
    el.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    fixture.detectChanges();
  };
  const saveButton = () => el.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const emailError = () => el.querySelector('mat-error')?.textContent?.trim() ?? '';
  const snackText = () => document.body.querySelector('.mdc-snackbar__label')?.textContent?.trim();

  it('shows the heading "Add employee" and an empty form with Status Active', () => {
    setup(() => of());
    expect(el.querySelector('h1')?.textContent).toBe('Add employee');
    expect(form().getRawValue().firstName).toBe('');
    expect(form().getRawValue().status).toBe('active');
  });

  it('AC3: a valid Save calls create, shows "Employee added" and navigates with { savedEmployeeId }', fakeAsync(() => {
    setup(() => of({ id: 9, ...({} as EmployeeDraft) }));
    create.and.callFake((d: EmployeeDraft) => of({ id: 9, ...d }));
    form().setValue(values);
    clickSave();
    expect(create).toHaveBeenCalledOnceWith(
      jasmine.objectContaining({ email: 'zara.young@example.com', hireDate: '2024-05-06' }),
    );
    expect(snackText()).toBe('Employee added');
    expect(navigate).toHaveBeenCalledOnceWith(['/employees'], { state: { savedEmployeeId: 9 } });
    flush();
  }));

  it('AC6: DuplicateEmailError shows the duplicate error under Email, does not navigate and keeps the values', () => {
    setup(() => throwError(() => new DuplicateEmailError()));
    form().setValue(values);
    clickSave();
    expect(emailError()).toBe('Another employee already uses this email.');
    expect(navigate).not.toHaveBeenCalled();
    expect(form().getRawValue().email).toBe('zara.young@example.com');
  });

  it('a second Save with the same taken email shows the duplicate error again', () => {
    setup(() => throwError(() => new DuplicateEmailError()));
    form().setValue(values);
    clickSave();
    expect(emailError()).toBe('Another employee already uses this email.');
    clickSave();
    expect(emailError()).toBe('Another employee already uses this email.');
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('another error shows the generic message in an alert, keeps the values and re-enables Save', () => {
    setup(() => throwError(() => new Error('boom')));
    form().setValue(values);
    clickSave();
    expect(el.querySelector('[role=alert]')?.textContent?.trim()).toBe(
      "The employee couldn't be saved. Try again.",
    );
    expect(form().getRawValue().firstName).toBe('Zara');
    expect(saveButton().disabled).toBeFalse();
    expect(navigate).not.toHaveBeenCalled();
  });

  it('Save is disabled while create is pending', () => {
    const pending = new Subject<Employee>();
    setup(() => pending);
    form().setValue(values);
    clickSave();
    expect(saveButton().disabled).toBeTrue();
    pending.error(new Error('boom'));
    fixture.detectChanges();
    expect(saveButton().disabled).toBeFalse();
  });

  it('Cancel navigates to /employees without calling create', () => {
    setup(() => of());
    Array.from(el.querySelectorAll<HTMLButtonElement>('button'))
      .find((b) => b.textContent?.trim() === 'Cancel')!
      .click();
    expect(navigate).toHaveBeenCalledOnceWith(['/employees']);
    expect(create).not.toHaveBeenCalled();
  });
});
