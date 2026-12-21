/* eslint-disable @typescript-eslint/no-non-null-assertion -- test helpers assert elements exist */
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { filter, first, firstValueFrom } from 'rxjs';
import { By } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { appConfig } from '../app.config';
import { EmployeeFormComponent } from './employee-form.component';

const zara = {
  firstName: 'Zara',
  lastName: 'Young',
  email: 'zara.young@example.com',
  department: 'Finance',
  jobTitle: 'Accountant',
  hireDate: new Date(2024, 4, 6) as Date | null,
  status: 'active' as const,
};

describe('add and edit an employee (end to end, real service and router)', () => {
  let harness: RouterTestingHarness;
  const el = () => harness.routeNativeElement as HTMLElement;
  const text = (n: Element | null | undefined) => n?.textContent?.trim() ?? '';
  const form = () =>
    harness.routeDebugElement!.query(By.directive(EmployeeFormComponent)).componentInstance
      .form as EmployeeFormComponent['form'];
  const settle = async () => {
    await TestBed.inject(ApplicationRef)
      .isStable.pipe(first((s) => s))
      .toPromise();
    harness.detectChanges();
  };
  /** Runs the click and, when it should navigate, waits for the router to finish. */
  const click = async (button: HTMLButtonElement, navigates: boolean) => {
    const ended = navigates
      ? firstValueFrom(
          TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)),
        )
      : Promise.resolve();
    button.click();
    await ended;
    await settle();
    harness.detectChanges();
  };
  const fillAndSave = async (values: Record<string, unknown>, navigates = true) => {
    form().patchValue(values);
    await click(el().querySelector<HTMLButtonElement>('button[type=submit]')!, navigates);
  };
  const rangeLabel = () => text(el().querySelector('.mat-mdc-paginator-range-label'));
  const url = () => TestBed.inject(Router).url;

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: appConfig.providers });
    harness = await RouterTestingHarness.create();
  });

  it('AC3: adding Zara Young returns to the list on page 2, shows her and highlights her row', async () => {
    await harness.navigateByUrl('/employees/new');
    await fillAndSave(zara);
    expect(url()).toBe('/employees');
    expect(rangeLabel()).toBe('6 – 9 of 9');
    expect(text(el().querySelector('tr.saved-row td.mat-column-name'))).toBe('Zara Young');
    expect(url()).not.toContain('?');
    expect(url().toLowerCase()).not.toContain('zara');
  });

  it("AC5: editing Maya Patel's job title shows the new title in the list", async () => {
    await harness.navigateByUrl('/employees/1/edit');
    expect(form().getRawValue().firstName).toBe('Maya');
    await fillAndSave({ jobTitle: 'Principal Engineer' });
    expect(url()).toBe('/employees');
    const row = Array.from(el().querySelectorAll('tr.mat-mdc-row')).find((r) =>
      text(r).includes('Maya Patel'),
    )!;
    expect(text(row)).toContain('Principal Engineer');
    expect(row.classList).toContain('saved-row');
  });

  it('AC6: a duplicate email in another case shows the error and leaves the list unchanged', async () => {
    await harness.navigateByUrl('/employees/new');
    await fillAndSave({ ...zara, email: 'MAYA.PATEL@example.com' }, false);
    expect(url()).toBe('/employees/new');
    expect(el().textContent).toContain('Another employee already uses this email.');
    await harness.navigateByUrl('/employees');
    await settle();
    expect(rangeLabel()).toBe('1 – 5 of 8');
  });

  it('Cancel leaves the list unchanged on page 1 with no highlight', async () => {
    await harness.navigateByUrl('/employees/new');
    await click(
      Array.from(el().querySelectorAll<HTMLButtonElement>('button')).find(
        (b) => text(b) === 'Cancel',
      )!,
      true,
    );
    expect(url()).toBe('/employees');
    expect(rangeLabel()).toBe('1 – 5 of 8');
    expect(el().querySelector('.saved-row')).toBeNull();
  });

  it('an unknown Edit id shows "Employee not found"', async () => {
    await harness.navigateByUrl('/employees/999/edit');
    expect(el().textContent).toContain('Employee not found');
    expect(
      Array.from(el().querySelectorAll('a')).some((a) => text(a) === 'Go to Employees'),
    ).toBeTrue();
  });

  it('no browser storage is written', async () => {
    await harness.navigateByUrl('/employees/new');
    await fillAndSave(zara);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});
