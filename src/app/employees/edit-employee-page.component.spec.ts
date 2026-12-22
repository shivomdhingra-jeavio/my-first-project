/* eslint-disable @typescript-eslint/no-non-null-assertion -- test helpers assert elements exist */
import { ComponentFixture, fakeAsync, flush, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { DuplicateEmailError, EmployeeNotFoundError } from '../core/employees/employee-errors';
import { Employee } from '../core/employees/employee.model';
import { EmployeeService } from '../core/employees/employee.service';
import { EmployeeFormComponent } from './employee-form.component';
import { EditEmployeePageComponent } from './edit-employee-page.component';

const maya: Employee = {
  id: 1,
  firstName: 'Maya',
  lastName: 'Patel',
  email: 'maya.patel@example.com',
  department: 'Engineering',
  jobTitle: 'Software Engineer',
  hireDate: '2019-03-11',
  status: 'active',
};

describe('EditEmployeePageComponent', () => {
  let fixture: ComponentFixture<EditEmployeePageComponent>;
  let el: HTMLElement;
  let navigate: jasmine.Spy;
  let getById: jasmine.Spy;
  let update: jasmine.Spy;

  function setup(
    options: {
      id?: string | null;
      loaded?: () => Observable<Employee | null>;
      updated?: () => Observable<Employee>;
    } = {},
  ): void {
    const { id = '1', loaded = () => of(maya), updated = () => of(maya) } = options;
    getById = jasmine.createSpy('getById').and.callFake(loaded);
    update = jasmine.createSpy('update').and.callFake(updated);
    TestBed.configureTestingModule({
      imports: [EditEmployeePageComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        {
          provide: EmployeeService,
          useValue: { getById, update, delete: jasmine.createSpy('delete') },
        },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } },
        },
      ],
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(EditEmployeePageComponent);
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
  const input = (label: string) =>
    Array.from(el.querySelectorAll('mat-form-field'))
      .find((f) => f.querySelector('mat-label')?.textContent?.trim() === label)!
      .querySelector('input')!;
  const snackText = () => document.body.querySelector('.mdc-snackbar__label')?.textContent?.trim();

  it('AC4: the form is pre-filled from getById', () => {
    setup();
    expect(el.querySelector('h1')?.textContent).toBe('Edit employee');
    expect(getById).toHaveBeenCalledOnceWith(1);
    expect(input('First name').value).toBe('Maya');
    expect(input('Email').value).toBe('maya.patel@example.com');
  });

  it('AC5: Save calls update(1, draft), shows "Changes saved" and navigates with { savedEmployeeId: 1 }', fakeAsync(() => {
    setup({ updated: () => of(maya) });
    form().patchValue({ jobTitle: 'Principal Engineer' });
    clickSave();
    expect(update).toHaveBeenCalledOnceWith(
      1,
      jasmine.objectContaining({ jobTitle: 'Principal Engineer' }),
    );
    expect(snackText()).toBe('Changes saved');
    expect(navigate).toHaveBeenCalledOnceWith(['/employees'], { state: { savedEmployeeId: 1 } });
    flush();
  }));

  it('DuplicateEmailError shows the duplicate error and does not navigate', () => {
    setup({ updated: () => throwError(() => new DuplicateEmailError()) });
    clickSave();
    expect(el.querySelector('mat-error')?.textContent?.trim()).toBe(
      'Another employee already uses this email.',
    );
    expect(navigate).not.toHaveBeenCalled();
  });

  it('EmployeeNotFoundError or any other error from update shows the generic save message', () => {
    for (const error of [new EmployeeNotFoundError(), new Error('boom')]) {
      TestBed.resetTestingModule();
      setup({ updated: () => throwError(() => error) });
      clickSave();
      expect(el.querySelector('[role=alert]')?.textContent?.trim()).toBe(
        "The employee couldn't be saved. Try again.",
      );
      expect(navigate).not.toHaveBeenCalled();
    }
  });

  it('getById returning null shows "Employee not found" with a link to /employees and no form', () => {
    setup({ loaded: () => of(null) });
    expect(el.textContent).toContain('Employee not found');
    const link = el.querySelector('a');
    expect(link?.textContent?.trim()).toBe('Go to Employees');
    expect(link?.getAttribute('href')).toBe('/employees');
    expect(el.querySelector('app-employee-form')).toBeNull();
  });

  it('an id that is not a positive whole number shows "Employee not found" and never calls getById', () => {
    for (const id of ['abc', '0', '-1', '1.5', '99999999999999999999', null]) {
      TestBed.resetTestingModule();
      setup({ id });
      expect(el.textContent).withContext(String(id)).toContain('Employee not found');
      expect(getById).withContext(String(id)).not.toHaveBeenCalled();
    }
  });

  it('a getById error shows the load failure message in an alert and no form', () => {
    setup({ loaded: () => throwError(() => new Error('boom')) });
    expect(el.querySelector('[role=alert]')?.textContent?.trim()).toBe(
      "The employee couldn't be loaded. Try again later.",
    );
    expect(el.querySelector('app-employee-form')).toBeNull();
  });

  it('Cancel navigates to /employees without calling update', () => {
    setup();
    Array.from(el.querySelectorAll<HTMLButtonElement>('button'))
      .find((b) => b.textContent?.trim() === 'Cancel')!
      .click();
    expect(navigate).toHaveBeenCalledOnceWith(['/employees']);
    expect(update).not.toHaveBeenCalled();
  });
});
