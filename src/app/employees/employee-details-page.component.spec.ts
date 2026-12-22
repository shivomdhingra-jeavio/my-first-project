import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { Observable, of, Subject, throwError } from 'rxjs';
import { EmployeeNotFoundError } from '../core/employees/employee-errors';
import { EMPLOYEE_SEED } from '../core/employees/employee-seed';
import { Employee } from '../core/employees/employee.model';
import { EmployeeService } from '../core/employees/employee.service';
import { EmployeeDetailsPageComponent } from './employee-details-page.component';

describe('EmployeeDetailsPageComponent', () => {
  const maya = EMPLOYEE_SEED[0];
  let fixture: ComponentFixture<EmployeeDetailsPageComponent>;
  let getById: jasmine.Spy;
  let remove: jasmine.Spy;
  let navigate: jasmine.Spy;

  interface SetupOptions {
    id?: string | null;
    loaded?: () => Observable<Employee | null>;
    removed?: () => Observable<void>;
  }

  function setup({
    id = '1',
    loaded = () => of(maya),
    removed = () => of(undefined),
  }: SetupOptions = {}) {
    getById = jasmine.createSpy('getById').and.callFake(loaded);
    remove = jasmine.createSpy('delete').and.callFake(removed);
    TestBed.configureTestingModule({
      imports: [EmployeeDetailsPageComponent],
      providers: [
        provideNoopAnimations(),
        provideRouter([]),
        { provide: EmployeeService, useValue: { getById, delete: remove } },
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } },
        },
      ],
    });
    navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true);
    fixture = TestBed.createComponent(EmployeeDetailsPageComponent);
    fixture.detectChanges();
  }

  const host = () => fixture.nativeElement as HTMLElement;
  const texts = (selector: string) =>
    Array.from(host().querySelectorAll(selector)).map((e) => e.textContent?.trim());
  const heading = () => host().querySelector('h1')?.textContent?.trim();
  const alertText = () => host().querySelector('[role=alert]')?.textContent?.trim();
  const link = (text: string) =>
    Array.from(host().querySelectorAll('a')).find((a) => a.textContent?.trim() === text);
  const byText = (root: ParentNode | null, text: string) =>
    Array.from(root?.querySelectorAll('button') ?? []).find((b) => b.textContent?.trim() === text);
  const pageButton = (text: string) => byText(host(), text) as HTMLButtonElement;
  const dialog = () => document.querySelector('mat-dialog-container');
  const dialogButton = (text: string) => byText(dialog(), text) as HTMLButtonElement;
  const snackText = () => document.querySelector('.mdc-snackbar__label')?.textContent?.trim();

  // The dialog and snackbar attach to ApplicationRef, which ticks when the zone settles.
  function settle() {
    fixture.detectChanges();
    flush();
    fixture.detectChanges();
  }
  function click(element: HTMLElement) {
    fixture.ngZone?.run(() => element.click());
    settle();
  }
  function confirmDelete() {
    click(pageButton('Delete'));
    click(dialogButton('Delete'));
  }

  it('AC1: shows the full name as the heading and all seven fields', () => {
    setup();
    expect(heading()).toBe('Maya Patel');
    expect(getById).toHaveBeenCalledOnceWith(1);
    expect(texts('dt')).toEqual([
      'First name',
      'Last name',
      'Email',
      'Department',
      'Job title',
      'Hire date',
      'Status',
    ]);
    expect(texts('dd')).toEqual([
      'Maya',
      'Patel',
      'maya.patel@example.com',
      'Engineering',
      'Software Engineer',
      'March 11, 2019',
      'Active',
    ]);
  });
  it('shows the status label for an on-leave employee', () => {
    setup({ loaded: () => of({ ...maya, status: 'on-leave' }) });
    expect(texts('dd')[6]).toBe('On leave');
  });
  it('has a Back to Employees link to /employees and no Edit button', () => {
    setup();
    expect(link('Back to Employees')?.getAttribute('href')).toBe('/employees');
    expect(texts('a, button')).not.toContain('Edit');
  });
  it('AC2: getById returning null shows "Employee not found" with Go to Employees, and no details or Delete', () => {
    setup({ loaded: () => of(null) });
    expect(heading()).toBe('Employee details');
    expect(host().textContent).toContain('Employee not found');
    expect(link('Go to Employees')?.getAttribute('href')).toBe('/employees');
    expect(host().querySelector('dl')).toBeNull();
    expect(pageButton('Delete')).toBeUndefined();
  });
  it('AC2: an id that is not a positive whole number shows "Employee not found" and never calls getById', () => {
    for (const id of ['abc', '0', '-1', '1.5', '99999999999999999999', null]) {
      TestBed.resetTestingModule();
      setup({ id });
      expect(host().textContent).withContext(String(id)).toContain('Employee not found');
      expect(getById).withContext(String(id)).not.toHaveBeenCalled();
    }
  });
  it('a getById error shows the load alert and no Delete', () => {
    setup({ loaded: () => throwError(() => new Error('boom')) });
    expect(heading()).toBe('Employee details');
    expect(alertText()).toBe("The employee couldn't be loaded. Try again later.");
    expect(pageButton('Delete')).toBeUndefined();
  });
  it('AC3: Delete opens a dialog that names the employee', fakeAsync(() => {
    setup();
    click(pageButton('Delete'));
    expect(document.querySelector('[mat-dialog-title]')?.textContent?.trim()).toBe(
      'Delete Maya Patel?',
    );
    click(dialogButton('Cancel'));
  }));
  it('AC4: confirming deletes the employee, shows "Employee deleted" and returns to the list', fakeAsync(() => {
    setup();
    click(pageButton('Delete'));
    fixture.ngZone?.run(() => dialogButton('Delete').click());
    fixture.detectChanges();
    // The snackbar closes itself after 4 seconds, so look before flushing its timer.
    tick(500);
    fixture.detectChanges();
    expect(remove).toHaveBeenCalledOnceWith(1);
    expect(snackText()).toBe('Employee deleted');
    expect(navigate).toHaveBeenCalledOnceWith(['/employees']);
    flush();
  }));
  it('AC5: Cancel, Escape or a backdrop click deletes nothing and leaves the page as it was', fakeAsync(() => {
    const escape = () => {
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true });
      Object.defineProperty(event, 'keyCode', { get: () => 27 });
      fixture.ngZone?.run(() => document.body.dispatchEvent(event));
      settle();
    };
    const dismissals: Record<string, () => void> = {
      cancel: () => click(dialogButton('Cancel')),
      escape,
      backdrop: () => click(document.querySelector('.cdk-overlay-backdrop') as HTMLElement),
    };
    for (const [name, dismiss] of Object.entries(dismissals)) {
      TestBed.resetTestingModule();
      setup();
      click(pageButton('Delete'));
      expect(dialog()).withContext(name).not.toBeNull();
      dismiss();
      expect(dialog()).withContext(name).toBeNull();
      expect(remove).withContext(name).not.toHaveBeenCalled();
      expect(navigate).withContext(name).not.toHaveBeenCalled();
      expect(heading()).withContext(name).toBe('Maya Patel');
      expect(pageButton('Delete').disabled).withContext(name).toBeFalse();
    }
  }));
  it('disables Delete while a delete is pending', fakeAsync(() => {
    setup({ removed: () => new Subject<void>() });
    confirmDelete();
    expect(pageButton('Delete').disabled).toBeTrue();
    expect(navigate).not.toHaveBeenCalled();
  }));
  it('a delete error shows the delete alert, enables Delete again and stays', fakeAsync(() => {
    for (const error of [new EmployeeNotFoundError(), new Error('boom')]) {
      TestBed.resetTestingModule();
      setup({ removed: () => throwError(() => error) });
      confirmDelete();
      expect(alertText()).toBe("The employee couldn't be deleted. Try again.");
      expect(pageButton('Delete').disabled).toBeFalse();
      expect(navigate).not.toHaveBeenCalled();
      expect(heading()).toBe('Maya Patel');
    }
  }));
  it('a retry after a failed delete clears the alert and returns to the list', fakeAsync(() => {
    let attempts = 0;
    setup({
      removed: () => (attempts++ === 0 ? throwError(() => new Error('boom')) : of(undefined)),
    });
    confirmDelete();
    expect(alertText()).toBeDefined();
    confirmDelete();
    expect(alertText()).toBeUndefined();
    expect(navigate).toHaveBeenCalledOnceWith(['/employees']);
  }));
});
