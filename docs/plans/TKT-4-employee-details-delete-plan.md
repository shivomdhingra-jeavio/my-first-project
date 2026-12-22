# View employee details and delete an employee Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let an HR administrator open a read-only details page for an employee from the Employees list (name link or row click) and delete that employee after a confirmation dialog that names them, with "Employee not found" for unknown ids.

**Architecture:** `EmployeeService` gains `delete(id): Observable<void>`. The in-memory service removes the record and keeps a `nextId` counter so ids are never reused (design D7, D8). A new lazy route `employees/:id` loads a standalone OnPush `EmployeeDetailsPageComponent` that loads like the Edit page, shows the seven fields, and deletes through a Material `ConfirmDeleteDialogComponent` (D2–D6). On the list, the name cell becomes a router link (the keyboard path) and a mouse-only `appRowLink` directive opens details on a click anywhere else on the row (D1).

**Tech Stack:** Angular 15.2 (standalone, OnPush, `inject()`, RxJS 7.8), Angular Material/CDK 15.2 (dialog, snack bar, button, table), Karma + Jasmine in headless Chrome, angular-eslint 15, Prettier.

**Spec:** `docs/specs/TKT-4-employee-details-delete-design.md`

**Project Context:** `my-first-project` has no `CLAUDE.md`, no `.claude/` folder and no stack file (`stack: []`). Its rules come from its `README.md` and the TKT-1/2/3 designs, and they win over the generic `design/` conventions where they differ: Angular 15 CLI file names (`*.component.ts`, `*.directive.ts`, `*-rules.ts`, not camelCase names), Karma + Jasmine, Observables with the `async` pipe (no signals), and the Angular 15 security mitigations. The security conventions in `design/security/` are never relaxed.

**Note on `fullName`:** the design lists `fullName(employee)` under the new `employee-details-rules.ts`. That exact function already exists in `src/app/employees/employee-list-rules.ts` (TKT-2) and returns `"<first> <last>"`. This plan reuses it instead of adding a copy (the architecture convention bans duplicated code; the design lets the plan adjust what goes in which file inside `employees/`). `employee-details-rules.ts` holds only `formatHireDate`.

## Global Constraints

- No new packages and no `package.json` change. Only modules already installed: `MatDialogModule`, `MatDialog`, `MatDialogRef`, `MAT_DIALOG_DATA` (`@angular/material/dialog` 15.2.9), `MatSnackBarModule`, `MatButtonModule`, `MatTableModule`, `RouterLink` (`@angular/router`).
- Standalone components and directives only. Components use `changeDetection: ChangeDetectionStrategy.OnPush`. Dependencies come through `inject()`. Observables are read with the `async` pipe (no signals). Use Angular 15 template syntax (`*ngIf`, no `@if`, no self-closing component tags) and Angular 15 inputs (no `required` inputs). After a programmatic state change, call `ChangeDetectorRef.markForCheck()` in that handler. Never drop OnPush.
- Security (design D10; Angular 15 exception from TKT-1):
  - Employee data is rendered by interpolation only. Never use `[innerHTML]` or `bypassSecurityTrust*`.
  - No `console.*` call with employee data, and no error logging.
  - Nothing is written to `localStorage`, `sessionStorage`, IndexedDB or cookies. No `HttpClient`.
  - Only the numeric id appears in a URL. The name never appears in the tab title, a URL, navigation state or logs.
  - The dialog receives only `{ name: string }`.
- Retention (DATA-03, D9): a delete removes the record from the in-memory working list only, so it lasts until reload. `EMPLOYEE_SEED` is never mutated. Ids are never reused within the page's life (D8).
- Exact copy (design "Copy" table):
  - Tab title: `Employee details` (shown as `Employee details | Employee Management`).
  - Details `<h1>`: the employee's full name. On the not-found and load-error states it is `Employee details`.
  - Field labels, in this order: `First name`, `Last name`, `Email`, `Department`, `Job title`, `Hire date`, `Status`.
  - Buttons and links: `Delete`, `Back to Employees`, `Go to Employees`.
  - Not found: `Employee not found`. Load error: `The employee couldn't be loaded. Try again later.` (`role="alert"`).
  - Dialog: title `Delete <First> <Last>?`; text `This removes them from the employee list. This can't be undone.`; buttons `Cancel` and `Delete`.
  - Snackbar: `Employee deleted` (4 seconds). Delete error: `The employee couldn't be deleted. Try again.` (`role="alert"`).
- Values:
  - Hire date is shown in en-US long form (`March 11, 2019`). It is built from the `YYYY-MM-DD` string's local date parts with a fixed month-name table, so it is the same in every locale and time zone.
  - Status labels come from `statusLabel` (`Active`, `On leave`, `Inactive`).
  - Ids are parsed with the existing `parseEmployeeId`.
  - After a delete, navigate to `['/employees']` with no extras, so the list opens on page 1 with the default view and no highlight.
- Tests:
  - Karma + Jasmine, no real waits (`fakeAsync`/`tick`/`flush`; the end-to-end spec uses the existing `ApplicationRef.isStable` pattern). No calls outside the browser. Fictional seed or `example.com` data only.
  - Run one spec with `npm test -- --include=<spec path>`.
  - Material 15 DOM is MDC: `tr.mat-mdc-row`, `.mat-column-name`, `.mat-mdc-paginator-range-label`, `mat-dialog-container`, `.mdc-snackbar__label`. If the installed version renders a different class, use the one it renders. Never weaken an assertion.
- Component style budget is 4 kB per component (`angular.json`). Keep `.scss` files small.
- Commit messages follow Conventional Commits, scoped to the area touched (for example `feat(employees): …`). All file paths are relative to the repo root (`my-first-project`). Never edit anything under `docs/specs/` or `docs/plans/`.
- Gates before the last commit: `npm run lint`, `npm test`, `npm run build` and `npm run format:check` all pass. Run `npx prettier --write <changed files>` to fix formatting.

## Review Focus

Inputs and conditions the design implies but its listed tests don't fully pin, most likely first:

1. A click on a row's **Edit** link or on the **name link** must start exactly one navigation (the link's own), not also the row's details navigation. Otherwise the two navigations race and Edit could land on details. (Task 5, Task 6)
2. **Deleting the newest employee (id 8) and then adding someone**: the new person gets id 9, and a second delete-then-add gets 10, never a reused id. `/employees/8` then shows "Employee not found", not someone else. (Task 1, Task 7)
3. **Closing the dialog with Escape or a backdrop click** closes it with `undefined`. That must count as cancel: no `delete` call and no navigation. (Task 4)
4. **A failed delete followed by a retry**: the alert shows, Delete is enabled again, and a second confirm that succeeds clears the alert and navigates. While a delete is pending, Delete stays disabled. (Task 4)
5. **A modified or non-primary click on a row** (Ctrl, Meta, Shift or Alt held, or the middle button), or a click on an element nested inside a button: no details navigation, so open-in-new-tab and inner controls keep their behaviour. (Task 5)

## Repo map

| Order | Repo | Tasks | What changes |
|---|---|---|---|
| 1 | my-first-project | 1–7 | `EmployeeService.delete` plus a never-reused id counter; `formatHireDate` rule; confirmation dialog; details page and `employees/:id` route; `appRowLink` directive; list name link and row click; end-to-end tests and README |

---

## Repo 1: my-first-project

### Task 1 [my-first-project]: `EmployeeService.delete` and ids that are never reused

**Files:**
- Modify: `src/app/core/employees/employee.service.ts`
- Modify: `src/app/core/employees/in-memory-employee.service.ts`
- Test: `src/app/core/employees/in-memory-employee.service.spec.ts`
- Modify (stubs only): `src/app/employees/employees-page.component.spec.ts`, `src/app/employees/add-employee-page.component.spec.ts`, `src/app/employees/edit-employee-page.component.spec.ts`, `src/app/app.component.spec.ts`

**Interfaces:**
- Consumes: `EmployeeNotFoundError` (`core/employees/employee-errors.ts`), `EMPLOYEE_SEED`, `Employee`, `EmployeeDraft` (existing).
- Produces:
  ```ts
  // employee.service.ts — added to the abstract class
  /** Removes the employee; emits once, then completes. Errors with EmployeeNotFoundError (unknown id); then nothing changes. */
  abstract delete(id: number): Observable<void>;
  ```
  `InMemoryEmployeeService.delete(id)` is lazy (`defer`). `create` takes its id from a private counter that starts at the highest seed id + 1 (9 for the current seed). The counter grows by one per successful create and never decreases.

- [ ] **Step 1: Write the failing tests** in `in-memory-employee.service.spec.ts`. Keep every existing test, including `create gives each new employee the highest id plus one` (it must still pass). Add:
  - `delete emits once and completes, and getAll then lists seven employees without id 8`: `await firstValueFrom(service.delete(8).pipe(toArray()))` equals `[undefined]`; `getAll` has length 7; no employee there has `id === 8`.
  - `delete of an unknown id errors with EmployeeNotFoundError and changes nothing`: `await failure(service.delete(99))` is `instanceof EmployeeNotFoundError`; `getAll` still has 8.
  - `deleting the same id twice errors the second time`: the first `delete(3)` succeeds; the second is `instanceof EmployeeNotFoundError`; `getAll` has 7.
  - `after a delete, getById returns null and update errors with EmployeeNotFoundError`: after `delete(1)`, `getById(1)` emits `null`, and `update(1, draft({ email: 'maya.patel@example.com' }))` fails with `EmployeeNotFoundError`.
  - `never reuses an id: after deleting the newest employee, create gives 9, then 10 after deleting 9` (Review Focus 2): `delete(8)`, then `create(draft())` has `id === 9`; `delete(9)`, then `create(draft({ email: 'other@example.com' }))` has `id === 10`.
  - `delete does nothing until subscribed`: call `service.delete(1)` without subscribing; `getAll` still has 8.
  - `EMPLOYEE_SEED is unchanged after a delete`: after `delete(8)`, `EMPLOYEE_SEED.length === 8` and `EMPLOYEE_SEED[7].id === 8`.

- [ ] **Step 2: Run the test to verify it fails**

  Run: `npm test -- --include=src/app/core/employees/in-memory-employee.service.spec.ts`
  Expected: compile FAIL (`Property 'delete' does not exist on type 'EmployeeService'`).

- [ ] **Step 3: Implement the contract and the service.**
  - `employee.service.ts`: add the abstract `delete` with the doc comment above.
  - `InMemoryEmployeeService`:
    - Add `private nextId = EMPLOYEE_SEED.reduce((max, e) => Math.max(max, e.id), 0) + 1;`.
    - In `create`, replace the "highest id + 1" computation with `const id = this.nextId++;`, taken only after the duplicate-email check passes.
    - `delete(id: number): Observable<void>` wraps its work in `defer`. Find the index. If there is none, return `throwError(() => new EmployeeNotFoundError())` without touching the list. Otherwise `splice` it out and return `of(undefined)`.
  - Stubs (so every stub covers the five-method contract, per the design's Testing section):
    - `employees-page.component.spec.ts`: add `delete: unused` to the typed `service: EmployeeService` stub. Without it the file won't compile.
    - `add-employee-page.component.spec.ts`: change `useValue: { create }` to `useValue: { create, delete: jasmine.createSpy('delete') }`.
    - `edit-employee-page.component.spec.ts`: change `useValue: { getById, update }` to `useValue: { getById, update, delete: jasmine.createSpy('delete') }`.
    - `app.component.spec.ts`: change `useValue: { getAll: () => of([]) }` to `useValue: { getAll: () => of([]), delete: jasmine.createSpy('delete') }`.

- [ ] **Step 4: Run the tests to verify they pass**

  Run: `npm test` then `npm run lint`
  Expected: the whole suite PASSES and lint is clean.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/core/employees src/app/employees/employees-page.component.spec.ts src/app/employees/add-employee-page.component.spec.ts src/app/employees/edit-employee-page.component.spec.ts src/app/app.component.spec.ts
  git commit -m "feat(employees): add delete to the employee service and never reuse ids"
  ```

### Task 2 [my-first-project]: `formatHireDate` display rule

**Files:**
- Create: `src/app/employees/employee-details-rules.ts`
- Test: `src/app/employees/employee-details-rules.spec.ts`

**Interfaces:**
- Consumes: `fromIsoDate(iso: string): Date` from `./employee-form-rules` (local midnight of that day).
- Produces (no Angular imports):
  ```ts
  /** 'YYYY-MM-DD' -> en-US long form, e.g. 'March 11, 2019', from local date parts (no time-zone shift, no locale dependence). */
  export function formatHireDate(iso: string): string;
  ```

- [ ] **Step 1: Write the failing tests** in `employee-details-rules.spec.ts`:
  - `formats a hire date as month name, day and year`: `formatHireDate('2019-03-11')` is `'March 11, 2019'`.
  - `handles the first and last day of a year and a leap day`: `'2024-01-01'` gives `'January 1, 2024'`, `'2024-12-31'` gives `'December 31, 2024'`, `'2024-02-29'` gives `'February 29, 2024'`.
  - `names all twelve months`: for `m` from 1 to 12, `formatHireDate(\`2023-${String(m).padStart(2, '0')}-15\`)` gives, in order, `'January 15, 2023'` through `'December 15, 2023'` (write the twelve expected strings out).
  - `keeps the calendar day of the string, with no time-zone shift`: `'2024-04-01'` gives `'April 1, 2024'`, and `'2017-08-21'` gives `'August 21, 2017'`. Parsing as UTC would show the previous day west of UTC.

- [ ] **Step 2: Run the test to verify it fails**

  Run: `npm test -- --include=src/app/employees/employee-details-rules.spec.ts`
  Expected: compile FAIL (`Cannot find module './employee-details-rules'`).

- [ ] **Step 3: Implement `formatHireDate(iso: string): string`** in `employee-details-rules.ts`: `fromIsoDate(iso)`, then `` `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}` ``. `MONTH_NAMES` is a module-level `readonly string[]` of the twelve English month names. Don't use `toLocaleDateString` or `DatePipe`; the output must not depend on the browser locale.

- [ ] **Step 4: Run the test to verify it passes**

  Run: `npm test -- --include=src/app/employees/employee-details-rules.spec.ts`
  Expected: PASS.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/employees/employee-details-rules.ts src/app/employees/employee-details-rules.spec.ts
  git commit -m "feat(employees): add the hire date display rule"
  ```

### Task 3 [my-first-project]: Confirmation dialog

**Files:**
- Create: `src/app/employees/confirm-delete-dialog.component.ts`
- Create: `src/app/employees/confirm-delete-dialog.component.html`
- Test: `src/app/employees/confirm-delete-dialog.component.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  export interface ConfirmDeleteDialogData { name: string } // display name only (D5, D10)
  @Component({ selector: 'app-confirm-delete-dialog', standalone: true, imports: [MatDialogModule, MatButtonModule], ... OnPush })
  export class ConfirmDeleteDialogComponent {
    readonly data: ConfirmDeleteDialogData; // inject(MAT_DIALOG_DATA)
  }
  ```
  Callers open it with `MatDialog.open<ConfirmDeleteDialogComponent, ConfirmDeleteDialogData, boolean>(ConfirmDeleteDialogComponent, { data: { name } })`. `afterClosed()` emits `true` (Delete), `false` (Cancel) or `undefined` (Escape or backdrop). Only `true` confirms.

- [ ] **Step 1: Write the failing tests** in `confirm-delete-dialog.component.spec.ts`:
  - Setup: `TestBed.configureTestingModule({ imports: [MatDialogModule], providers: [provideNoopAnimations()] })`.
  - Helper `open()`: inside `fakeAsync`, call `TestBed.inject(NgZone).run(() => TestBed.inject(MatDialog).open(ConfirmDeleteDialogComponent, { data: { name: 'Maya Patel' } }))`. Subscribe to `afterClosed()`, recording the result in a local `let closedWith: boolean | undefined | 'open' = 'open'`. Then `TestBed.inject(ApplicationRef).tick(); flush();`.
  - Query everything from `document` (the dialog renders in the overlay container).
  - `AC3: the title names the employee and the text explains the delete`:
    - `[mat-dialog-title]` text is `'Delete Maya Patel?'`.
    - `mat-dialog-content` text is `"This removes them from the employee list. This can't be undone."`.
    - The button texts are `['Cancel', 'Delete']`, and both have `type="button"`.
  - `is labelled by its title`: `mat-dialog-container`'s `aria-labelledby` equals the `[mat-dialog-title]` element's `id`.
  - `puts focus on Cancel first`: `document.activeElement?.textContent?.trim()` is `'Cancel'`.
  - `Cancel closes with false`: click Cancel, `flush()`; `closedWith === false`; `document.querySelector('mat-dialog-container')` is `null`.
  - `Delete closes with true`: click Delete, `flush()`; `closedWith === true`.
  - `renders the name as text, never as HTML`: open with `{ name: '<b>Maya</b> Patel' }`; the title's `textContent` is `'Delete <b>Maya</b> Patel?'`, and the title contains no `b` element.

- [ ] **Step 2: Run the test to verify it fails**

  Run: `npm test -- --include=src/app/employees/confirm-delete-dialog.component.spec.ts`
  Expected: compile FAIL (`Cannot find module './confirm-delete-dialog.component'`).

- [ ] **Step 3: Implement the component.** The class is as in the Interfaces block, with `readonly data = inject<ConfirmDeleteDialogData>(MAT_DIALOG_DATA)`. Template (exact copy per D5):

  ```html
  <h2 mat-dialog-title>Delete {{ data.name }}?</h2>
  <mat-dialog-content>
    <p>This removes them from the employee list. This can't be undone.</p>
  </mat-dialog-content>
  <mat-dialog-actions>
    <button mat-button type="button" [mat-dialog-close]="false" cdkFocusInitial>Cancel</button>
    <button mat-flat-button color="warn" type="button" [mat-dialog-close]="true">Delete</button>
  </mat-dialog-actions>
  ```

  `mat-dialog-title` sets the container's `aria-labelledby`. `cdkFocusInitial` is read by the dialog's focus trap (default `autoFocus: 'first-tabbable'`). Focus returns to the opener on close (default `restoreFocus`).

- [ ] **Step 4: Run the test to verify it passes**

  Run: `npm test -- --include=src/app/employees/confirm-delete-dialog.component.spec.ts`
  Expected: PASS. If the installed 15.2 dialog finishes opening one zone turn later, add one more `ApplicationRef.tick(); flush();` in `open()`. Never weaken an assertion.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/employees/confirm-delete-dialog.component.*
  git commit -m "feat(employees): add the delete confirmation dialog"
  ```

### Task 4 [my-first-project]: Employee details page and the `employees/:id` route

**Files:**
- Create: `src/app/employees/employee-details-page.component.ts`
- Create: `src/app/employees/employee-details-page.component.html`
- Create: `src/app/employees/employee-details-page.component.scss`
- Test: `src/app/employees/employee-details-page.component.spec.ts`
- Modify: `src/app/app.routes.ts`
- Modify (tests): `src/app/app.routes.spec.ts`

**Interfaces:**
- Consumes:
  - `EmployeeService.getById` and `EmployeeService.delete` (Task 1).
  - `formatHireDate` (Task 2).
  - `ConfirmDeleteDialogComponent` and `ConfirmDeleteDialogData` (Task 3).
  - `parseEmployeeId` (`./employee-form-rules`), plus `fullName` and `statusLabel` (`./employee-list-rules`).
- Produces:
  - `EmployeeDetailsPageComponent` (selector `app-employee-details-page`, standalone, OnPush). Its imports are `NgIf, AsyncPipe, RouterLink, MatButtonModule, MatDialogModule, MatSnackBarModule`.
  - Public members: `view$: Observable<DetailsView>`, `isDeleting = false`, `hasDeleteError = false`, `readonly statusLabel = statusLabel`, `readonly formatHireDate = formatHireDate`, `onDelete(employee: Employee): void`.
  - `type DetailsView = { status: 'loaded'; employee: Employee } | { status: 'not-found' } | { status: 'error' }`.
  - Route `{ path: 'employees/:id', title: 'Employee details', loadComponent: () => import('./employees/employee-details-page.component').then((m) => m.EmployeeDetailsPageComponent) }`. Insert it after `employees/new` and before `employees/:id/edit`.

- [ ] **Step 1: Write the failing page tests** in `employee-details-page.component.spec.ts`.

  **Setup:** mirror `edit-employee-page.component.spec.ts`:
  - `setup({ id = '1', loaded = () => of(maya), removed = () => of(undefined) })`. `maya` is the seed record for id 1.
  - Spies: `getById` and `remove`, provided as `{ provide: EmployeeService, useValue: { getById, delete: remove } }`.
  - Also provide `provideNoopAnimations()`, `provideRouter([])` and `ActivatedRoute` with `snapshot.paramMap`.
  - Spy `navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true)`.
  - Helpers:
    - `settle()` runs `fixture.detectChanges(); flush(); fixture.detectChanges();`. The dialog and snackbar attach to `ApplicationRef`, which ticks when the zone settles.
    - `pageButton(text)`: a button inside the fixture.
    - `dialogButton(text)`: a button inside `document.querySelector('mat-dialog-container')`.
    - `snackText()`: `.mdc-snackbar__label` text.

  **Tests:**
  - `AC1: shows the full name as the heading and all seven fields`:
    - `<h1>` is `'Maya Patel'`, and `getById` was called once with `1`.
    - The `dt` texts are `['First name', 'Last name', 'Email', 'Department', 'Job title', 'Hire date', 'Status']`.
    - The `dd` texts are `['Maya', 'Patel', 'maya.patel@example.com', 'Engineering', 'Software Engineer', 'March 11, 2019', 'Active']`.
  - `shows the status label for an on-leave employee`: with `{ ...maya, status: 'on-leave' }`, the last `dd` is `'On leave'`.
  - `has a Back to Employees link to /employees and no Edit button`:
    - The link text is `'Back to Employees'` and its `href` is `'/employees'`.
    - No button or link has the text `Edit`.
  - `AC2: getById returning null shows "Employee not found" with Go to Employees, and no details or Delete`:
    - `<h1>` is `'Employee details'`, and the text contains `Employee not found`.
    - The `Go to Employees` link has `href` `'/employees'`.
    - There is no `dl` and no `Delete` button.
  - `AC2: an id that is not a positive whole number shows "Employee not found" and never calls getById`: loop over `['abc', '0', '-1', '1.5', '99999999999999999999', null]` with `TestBed.resetTestingModule()` between runs, as the Edit spec does.
  - `a getById error shows the load alert and no Delete`:
    - `<h1>` is `'Employee details'`.
    - `[role=alert]` text is `"The employee couldn't be loaded. Try again later."`.
    - There is no `Delete` button.
  - `AC3: Delete opens a dialog that names the employee` (`fakeAsync`): click `Delete`, `settle()`; `[mat-dialog-title]` text is `'Delete Maya Patel?'`.
  - `AC4: confirming deletes the employee, shows "Employee deleted" and returns to the list` (`fakeAsync`):
    - Click `Delete`, `settle()`, click the dialog's `Delete`, `settle()`.
    - `remove` was called once with `1`, and `snackText()` is `'Employee deleted'`.
    - `navigate` was called once with exactly `['/employees']` (no second argument).
    - End with `flush()`.
  - `AC5: Cancel, Escape or a backdrop click deletes nothing and leaves the page as it was` (`fakeAsync`, Review Focus 3). Run three cases, with a fresh `setup` each:
    - (a) click the dialog's `Cancel`;
    - (b) dispatch on `document.body` a `new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })` with `Object.defineProperty(event, 'keyCode', { get: () => 27 })`. The CDK overlay reads `keyCode`.
    - (c) click `.cdk-overlay-backdrop`.

    After `settle()` in each case:
    - `mat-dialog-container` is gone, and `remove` and `navigate` were not called.
    - `<h1>` is still `'Maya Patel'`, and the page's `Delete` button is enabled.
  - `disables Delete while a delete is pending` (`fakeAsync`, Review Focus 4): `removed: () => new Subject<void>()`. After confirming, the page's `Delete` has `disabled === true` and `navigate` was not called.
  - `a delete error shows the delete alert, enables Delete again and stays` (`fakeAsync`): loop over `new EmployeeNotFoundError()` and `new Error('boom')`, resetting between runs.
    - `[role=alert]` text is `"The employee couldn't be deleted. Try again."`.
    - `Delete` is enabled, `navigate` was not called, and `<h1>` is still `'Maya Patel'`.
  - `a retry after a failed delete clears the alert and returns to the list` (`fakeAsync`, Review Focus 4):
    - `remove` fails the first time (`throwError`) and succeeds the second time (`of(undefined)`).
    - After the second confirm, there is no `[role=alert]` and `navigate` was called with `['/employees']`.

- [ ] **Step 2: Write the failing route tests** in `app.routes.spec.ts`:
  - In `shows Page not found for nested unknown paths, with a query string and fragment`, remove `'/employees/123'` from the URL list. The other two URLs and the title assertion stay.
  - Add `shows the Employee details page at /employees/1 with a title that has no name in it`:
    - `heading()` is `'Maya Patel'`.
    - The tab title is `'Employee details | Employee Management'` and doesn't contain `Maya`.
  - Add `shows "Employee not found" on the details page for /employees/123`: `heading()` is `'Employee details'`, and the routed element's text contains `Employee not found`.
  - Keep `shows the Edit employee page at /employees/1/edit with its title` and `still shows Page not found for /employees/1/edit/extra` unchanged. They must still pass with the new route.

- [ ] **Step 3: Run the tests to verify they fail**

  Run: `npm test -- --include=src/app/employees/employee-details-page.component.spec.ts` and `npm test -- --include=src/app/app.routes.spec.ts`
  Expected: the first gives a compile FAIL (missing component). The second FAILS on the two new tests (`/employees/1` shows "Page not found").

- [ ] **Step 4: Implement the page and the route.**
  - `view$`: build it like `EditEmployeePageComponent.view$`. Use `parseEmployeeId(inject(ActivatedRoute).snapshot.paramMap.get('id'))`. A `null` id gives `of({ status: 'not-found' })`. Otherwise call `getById`, map `null` to not-found, and catch errors as `{ status: 'error' }`.
  - `onDelete(employee)`:
    - Open the dialog with `{ data: { name: fullName(employee) } }` and subscribe to `afterClosed()`.
    - If the result isn't `true`, return.
    - Otherwise set `hasDeleteError = false` and `isDeleting = true`, call `markForCheck()`, then `employeeService.delete(employee.id).subscribe({ ... })`.
    - `next`: `snackBar.open('Employee deleted', undefined, { duration: 4000 })`, then `void router.navigate(['/employees'])`.
    - `error`: set `isDeleting = false` and `hasDeleteError = true`, then `markForCheck()`. Don't log anything.
  - Template:

    ```html
    <ng-container *ngIf="view$ | async as view">
      <ng-container *ngIf="view.status === 'loaded'">
        <h1>{{ view.employee.firstName }} {{ view.employee.lastName }}</h1>
        <dl class="details">
          <dt>First name</dt>
          <dd>{{ view.employee.firstName }}</dd>
          <dt>Last name</dt>
          <dd>{{ view.employee.lastName }}</dd>
          <dt>Email</dt>
          <dd>{{ view.employee.email }}</dd>
          <dt>Department</dt>
          <dd>{{ view.employee.department }}</dd>
          <dt>Job title</dt>
          <dd>{{ view.employee.jobTitle }}</dd>
          <dt>Hire date</dt>
          <dd>{{ formatHireDate(view.employee.hireDate) }}</dd>
          <dt>Status</dt>
          <dd>{{ statusLabel(view.employee.status) }}</dd>
        </dl>
        <p *ngIf="hasDeleteError" role="alert">The employee couldn't be deleted. Try again.</p>
        <div class="actions">
          <button
            mat-flat-button
            color="warn"
            type="button"
            [disabled]="isDeleting"
            (click)="onDelete(view.employee)"
          >
            Delete
          </button>
          <a mat-button routerLink="/employees">Back to Employees</a>
        </div>
      </ng-container>
      <ng-container *ngIf="view.status !== 'loaded'">
        <h1>Employee details</h1>
        <ng-container *ngIf="view.status === 'not-found'">
          <p>Employee not found</p>
          <a routerLink="/employees">Go to Employees</a>
        </ng-container>
        <p *ngIf="view.status === 'error'" role="alert">
          The employee couldn't be loaded. Try again later.
        </p>
      </ng-container>
    </ng-container>
    ```

  - `.scss`:
    - `.details` is a two-column grid: `grid-template-columns: max-content 1fr`, `column-gap: 24px`, `row-gap: 8px`.
    - `dt` uses `font-weight: 500`, and `dd` uses `margin: 0`.
    - `.actions` uses `display: flex`, `gap: 8px` and `margin-top: 24px`.
  - `app.routes.ts`: insert the route from the Interfaces block.

- [ ] **Step 5: Run the tests to verify they pass**

  Run: `npm test` then `npm run lint`
  Expected: the whole suite PASSES and lint is clean.

- [ ] **Step 6: Commit**

  ```bash
  git add src/app/employees/employee-details-page.component.* src/app/app.routes.ts src/app/app.routes.spec.ts
  git commit -m "feat(employees): add the employee details page with confirmed delete"
  ```

### Task 5 [my-first-project]: `appRowLink` directive

**Files:**
- Create: `src/app/employees/row-link.directive.ts`
- Test: `src/app/employees/row-link.directive.spec.ts`

**Interfaces:**
- Produces:
  ```ts
  @Directive({ selector: '[appRowLink]', standalone: true, host: { class: 'row-link' } })
  export class RowLinkDirective {
    @Input() appRowLink: readonly unknown[] = []; // router commands, e.g. ['/employees', 7]
  }
  ```
  - On a host `click` it calls `Router.navigate([...this.appRowLink])`, but only for a plain primary click: `event.button === 0` and none of `ctrlKey`, `metaKey`, `shiftKey` or `altKey`.
  - It also requires that the event target is not inside an `a`, `button` or `input` within the host. Check this with `target instanceof Element`, then `const control = target.closest('a, button, input')`, and ignore the click when `control && host.contains(control)`.
  - It adds no `tabindex` and no `role`. The keyboard path is the name link (D1).

- [ ] **Step 1: Write the failing tests** in `row-link.directive.spec.ts`.

  **Setup:**
  - A test host component: selector `app-row-link-host`, standalone, OnPush, `imports: [RowLinkDirective]`, with this template:
    `<table><tbody><tr [appRowLink]="['/employees', 7]"><td class="cell">Cell</td><td><a class="inner-link">Link</a> <button type="button"><span class="inner-span">Button</span></button> <input aria-label="Box" /></td></tr></tbody></table>`.
    The `a` has no `href`, so the test browser never navigates.
  - Configure with `provideRouter([])` and spy `navigate = spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true)`.
  - Clicks use `element.click()`. Modified clicks use `dispatchEvent(new MouseEvent('click', { bubbles: true, button, ctrlKey, ... }))`.

  **Tests:**
  - `navigates to the commands on a primary click on a cell`: `navigate` was called once with `['/employees', 7]`.
  - `ignores clicks on a link, a button, an element inside a button, or an input in the row` (Review Focus 1, 5): click `.inner-link`, the `button`, `.inner-span` and the `input`; `navigate` was not called.
  - `ignores Ctrl, Meta, Shift and Alt clicks and a middle click` (Review Focus 5): run one dispatch per modifier, plus `{ button: 1 }`; `navigate` was not called.
  - `marks the row for the pointer cursor without making it a tab stop`: the `tr` has class `row-link`, and it has no `tabindex` or `role` attribute.

- [ ] **Step 2: Run the test to verify it fails**

  Run: `npm test -- --include=src/app/employees/row-link.directive.spec.ts`
  Expected: compile FAIL (`Cannot find module './row-link.directive'`).

- [ ] **Step 3: Implement `RowLinkDirective`** as in the Interfaces block.
  - Use `inject(Router)` and `inject<ElementRef<HTMLElement>>(ElementRef)`.
  - Handle the click in `@HostListener('click', ['$event']) onClick(event: MouseEvent): void`, with the guard in a private `isPlainClickOutsideControls(event: MouseEvent): boolean`.
  - Navigate with `void this.router.navigate([...this.appRowLink])`.

- [ ] **Step 4: Run the test to verify it passes**

  Run: `npm test -- --include=src/app/employees/row-link.directive.spec.ts` then `npm run lint`
  Expected: PASS, and lint is clean.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/employees/row-link.directive.ts src/app/employees/row-link.directive.spec.ts
  git commit -m "feat(employees): add the row link directive for mouse clicks on table rows"
  ```

### Task 6 [my-first-project]: Employees list: name link and row click

**Files:**
- Modify: `src/app/employees/employees-page.component.html`
- Modify: `src/app/employees/employees-page.component.ts`
- Modify: `src/app/employees/employees-page.component.scss`
- Test: `src/app/employees/employees-page.component.spec.ts`

**Interfaces:**
- Consumes: `RowLinkDirective` (`[appRowLink]`, Task 5); the details route `/employees/<id>` (Task 4).
- Produces: no new public members. The name cell links to `/employees/<id>`, and each data row carries `[appRowLink]="['/employees', row.id]"`.

- [ ] **Step 1: Write the failing tests** in `employees-page.component.spec.ts`, inside `describe('Add, Edit and the saved row')`:
  - Fix the existing test `gives every row an Edit link to /employees/<id>/edit labelled with the name`. Its selector `tr.mat-mdc-row a` would now find the name link, so change it to `tr.mat-mdc-row td.mat-column-actions a`. The assertions stay the same.
  - `makes each name a link to that employee's details`:
    - The first row's `td.mat-column-name a` has text `'Aisha Khan'` and `href` `'/employees/' + idOf('Aisha')`.
    - Every row's name cell holds exactly one `a`.
  - `clicking a row outside the name and Edit opens that employee's details` (AC1):
    - Spy `navigate` on `TestBed.inject(Router)` after `createPage()`.
    - Click the first row's `td.mat-column-email`.
    - `navigate` was called once with `['/employees', idOf('Aisha')]`.
  - `clicking a row's Edit link opens only the Edit page` (Review Focus 1):
    - Spy both `navigate` and `navigateByUrl` (`.and.resolveTo(true)`) and click the first row's `td.mat-column-actions a`.
    - `navigate` was not called.
    - `navigateByUrl` was called once, and `router.serializeUrl(navigateByUrl.calls.mostRecent().args[0])` is `'/employees/' + idOf('Aisha') + '/edit'`.
  - `clicking a name link opens details once, through the link only`: same spies, then click the first row's `td.mat-column-name a`. `navigate` was not called; `navigateByUrl` was called once with a URL that serializes to `'/employees/' + idOf('Aisha')`.
  - `rows are marked for the pointer cursor`: every `tr.mat-mdc-row` has class `row-link`.
  - Every existing column, sort, filter, paging and highlight test must still pass. `names(el)` still reads `'Aisha Khan'` from the cell text.

- [ ] **Step 2: Run the test to verify it fails**

  Run: `npm test -- --include=src/app/employees/employees-page.component.spec.ts`
  Expected: FAIL on the new tests (no name link, no row navigation, no `row-link` class).

- [ ] **Step 3: Implement.**
  - Name cell: keep the `td` (sticky column, sort header and white background unchanged) and put its text in `<a [routerLink]="['/employees', employee.id]">{{ employee.firstName }} {{ employee.lastName }}</a>`.
  - Data row: `<tr mat-row *matRowDef="let row; columns: displayedColumns" [class.saved-row]="row.id === savedEmployeeId" [appRowLink]="['/employees', row.id]"></tr>`.
  - Add `RowLinkDirective` to the component's `imports`.
  - `.scss`: add `tr.row-link { cursor: pointer; }`.

- [ ] **Step 4: Run the tests to verify they pass**

  Run: `npm test` then `npm run lint`
  Expected: the whole suite PASSES. Lint is clean with no rule disabled: the row has no `(click)` binding, so `click-events-have-key-events` and `interactive-supports-focus` stay met, and the name link is the keyboard path.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/employees/employees-page.component.*
  git commit -m "feat(employees): open employee details from the name link or a row click"
  ```

### Task 7 [my-first-project]: End-to-end tests and README

**Files:**
- Create: `src/app/employees/employee-details-delete.e2e.spec.ts`
- Modify: `README.md`

**Interfaces:**
- Consumes: `appConfig` (real `InMemoryEmployeeService`, router and animations), plus every task above.

- [ ] **Step 1: Write the end-to-end tests** in `employee-details-delete.e2e.spec.ts`.

  **Setup:** copy the harness pattern from `employee-add-edit.e2e.spec.ts`:
  - `beforeEach` clears `localStorage` and `sessionStorage`, configures `appConfig.providers` and creates the `RouterTestingHarness`.
  - Reuse its `el`, `text`, `settle`, `click(element, navigates)`, `rangeLabel` and `url` helpers. Widen `click` to take `HTMLElement`.
  - Add `rowOf(name)`: the `tr.mat-mdc-row` whose name cell text is `name`.
  - Add `dialogButton(text)`: a button inside `document.querySelector('mat-dialog-container')`.

  **Tests:**
  - `AC1: clicking Maya Patel's row opens her details`:
    - On `/employees`, click `rowOf('Maya Patel')`'s `td.mat-column-email` (navigates).
    - `url()` is `'/employees/1'` and the `<h1>` is `'Maya Patel'`.
    - The text contains `maya.patel@example.com` and `March 11, 2019`.
  - `AC1: the name link opens the same details page`: on `/employees`, click the `a` in `rowOf('Maya Patel')`'s name cell; `url()` is `'/employees/1'`.
  - `AC2: an unknown id shows "Employee not found" with Go to Employees`:
    - Open `/employees/999`.
    - The text contains `Employee not found`, and an `a` with text `Go to Employees` exists.
  - `AC3 + AC4: confirming removes Maya and returns to the list without her`:
    - On `/employees/1`, click `Delete` (no navigation) and `settle()`.
    - The `[mat-dialog-title]` text is `'Delete Maya Patel?'`.
    - Click `dialogButton('Delete')` (navigates).
    - `url()` is `'/employees'` and `rangeLabel()` is `'1 – 5 of 7'`.
    - `rowOf('Maya Patel')` is `undefined` on page 1 and on page 2 (go next with `.mat-mdc-paginator-navigation-next`).
    - `.mdc-snackbar__label` text is `'Employee deleted'`.
    - Navigating to `/employees/1` and `/employees/1/edit` shows `Employee not found`.
  - `AC5: cancelling leaves Maya and the list unchanged`:
    - On `/employees/1`, click `Delete`, `settle()`, then click `dialogButton('Cancel')` (no navigation) and `settle()`.
    - `url()` is `'/employees/1'`, `<h1>` is `'Maya Patel'`, and `mat-dialog-container` is gone.
    - Navigating to `/employees` shows `rangeLabel()` `'1 – 5 of 8'`.
  - `a deleted employee's id is never given to someone new` (Review Focus 2):
    - On `/employees/8`, delete Lucas Martin (confirm).
    - Then open `/employees/new` and add Zara Young with the values the add/edit e2e spec uses.
    - Afterwards, `/employees/8` shows `Employee not found` and `/employees/9` shows `<h1>` `'Zara Young'`.
  - `no browser storage is written by a delete`: after a confirmed delete, `localStorage.length` and `sessionStorage.length` are `0`.

- [ ] **Step 2: Run the tests**

  Run: `npm test -- --include=src/app/employees/employee-details-delete.e2e.spec.ts`
  Expected: PASS (tasks 1–6 are in place). If one fails, fix the code or the helper's waiting, never the expectation.

- [ ] **Step 3: Update `README.md`.**
  - Intro paragraph: employees can also be viewed and deleted; deletes last until reload, like adds and edits.
  - "Employees page" list: add "Each name links to that employee's details; a click anywhere else on the row opens them too (Edit still opens Edit)."
  - New section "## Employee details and delete":
    - Page `/employees/:id` (tab "Employee details") shows the seven fields, with the hire date written out ("March 11, 2019").
    - "Delete" asks "Delete <name>?" with Cancel selected first. Escape or a click outside cancels.
    - Confirming returns to the list with "Employee deleted".
    - An unknown or invalid id shows "Employee not found" with "Go to Employees".
    - Ids are never reused after a delete.
  - "Layout of `src/app/`" → `employees/`: add `employee-details-page.component.*`, `confirm-delete-dialog.component.*`, `row-link.directive.ts` (`appRowLink`) and `employee-details-rules.ts`.
  - "Swapping the data source": the class now has **five** methods: add `delete(id)`. Backend contract: `DELETE /employees/{id}` answers 204 on success and 404 for an unknown id (mapped to `EmployeeNotFoundError` from `delete`), and the server never reuses ids.

- [ ] **Step 4: Run every gate**

  Run: `npm run lint`, `npm test`, `npm run build`, `npm run format:check`
  Expected: all four PASS. If formatting fails, run `npx prettier --write <changed files>` and re-run `npm run format:check`.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/employees/employee-details-delete.e2e.spec.ts README.md
  git commit -m "test(employees): cover details and delete end to end; document them in the README"
  ```
