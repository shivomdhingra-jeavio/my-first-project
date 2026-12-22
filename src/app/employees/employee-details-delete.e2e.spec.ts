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

describe('employee details and delete (end to end, real service and router)', () => {
  let harness: RouterTestingHarness;
  const el = () => harness.routeNativeElement as HTMLElement;
  const text = (n: Element | null | undefined) => n?.textContent?.trim() ?? '';
  const settle = async () => {
    await TestBed.inject(ApplicationRef)
      .isStable.pipe(first((s) => s))
      .toPromise();
    harness.detectChanges();
  };
  /** Runs the click and, when it should navigate, waits for the router to finish. */
  const click = async (element: HTMLElement, navigates: boolean) => {
    const ended = navigates
      ? firstValueFrom(
          TestBed.inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd)),
        )
      : Promise.resolve();
    element.click();
    await ended;
    await settle();
    harness.detectChanges();
  };
  const open = async (url: string) => {
    await harness.navigateByUrl(url);
    await settle();
  };
  const url = () => TestBed.inject(Router).url;
  const heading = () => text(el().querySelector('h1'));
  const rangeLabel = () => text(el().querySelector('.mat-mdc-paginator-range-label'));
  const rowOf = (name: string) =>
    Array.from(el().querySelectorAll<HTMLElement>('tr.mat-mdc-row')).find(
      (r) => text(r.querySelector('td.mat-column-name')) === name,
    );
  const byText = (root: ParentNode, selector: string, value: string) =>
    Array.from(root.querySelectorAll<HTMLElement>(selector)).find((e) => text(e) === value)!;
  const pageDelete = () => byText(el(), 'button', 'Delete');
  const dialog = () => document.querySelector('mat-dialog-container');
  const dialogButton = (value: string) => byText(dialog()!, 'button', value);
  const deleteCurrentEmployee = async () => {
    await click(pageDelete(), false);
    await click(dialogButton('Delete'), true);
  };

  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({ providers: appConfig.providers });
    harness = await RouterTestingHarness.create();
  });

  it("AC1: clicking Maya Patel's row opens her details", async () => {
    await open('/employees');
    await click(rowOf('Maya Patel')!.querySelector<HTMLElement>('td.mat-column-email')!, true);
    expect(url()).toBe('/employees/1');
    expect(heading()).toBe('Maya Patel');
    expect(el().textContent).toContain('maya.patel@example.com');
    expect(el().textContent).toContain('March 11, 2019');
  });

  it('AC1: the name link opens the same details page', async () => {
    await open('/employees');
    await click(rowOf('Maya Patel')!.querySelector<HTMLElement>('td.mat-column-name a')!, true);
    expect(url()).toBe('/employees/1');
  });

  it('AC2: an unknown id shows "Employee not found" with Go to Employees', async () => {
    await open('/employees/999');
    expect(el().textContent).toContain('Employee not found');
    expect(byText(el(), 'a', 'Go to Employees')).toBeDefined();
  });

  it('AC3 + AC4: confirming removes Maya and returns to the list without her', async () => {
    await open('/employees/1');
    await click(pageDelete(), false);
    expect(text(document.querySelector('[mat-dialog-title]'))).toBe('Delete Maya Patel?');
    await click(dialogButton('Delete'), true);
    expect(url()).toBe('/employees');
    expect(text(document.querySelector('.mdc-snackbar__label'))).toBe('Employee deleted');
    expect(rangeLabel()).toBe('1 – 5 of 7');
    expect(rowOf('Maya Patel')).toBeUndefined();
    await click(el().querySelector<HTMLElement>('.mat-mdc-paginator-navigation-next')!, false);
    expect(rowOf('Maya Patel')).toBeUndefined();
    for (const address of ['/employees/1', '/employees/1/edit']) {
      await open(address);
      expect(el().textContent).withContext(address).toContain('Employee not found');
    }
  });

  it('AC5: cancelling leaves Maya and the list unchanged', async () => {
    await open('/employees/1');
    await click(pageDelete(), false);
    await click(dialogButton('Cancel'), false);
    expect(url()).toBe('/employees/1');
    expect(heading()).toBe('Maya Patel');
    expect(dialog()).toBeNull();
    await open('/employees');
    expect(rangeLabel()).toBe('1 – 5 of 8');
  });

  it("a deleted employee's id is never given to someone new", async () => {
    await open('/employees/8');
    await deleteCurrentEmployee();
    await open('/employees/new');
    const form = harness.routeDebugElement!.query(By.directive(EmployeeFormComponent))
      .componentInstance.form as EmployeeFormComponent['form'];
    form.patchValue(zara);
    await click(el().querySelector<HTMLElement>('button[type=submit]')!, true);
    await open('/employees/8');
    expect(el().textContent).toContain('Employee not found');
    // The page reads its id once, and in the app one details page never leads straight to another.
    await open('/employees');
    await open('/employees/9');
    expect(heading()).toBe('Zara Young');
  });

  it('no browser storage is written by a delete', async () => {
    await open('/employees/1');
    await deleteCurrentEmployee();
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});
