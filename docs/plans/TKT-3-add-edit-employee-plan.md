# Add and edit an employee Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let an HR administrator add a new employee and edit an existing one through one validated reactive form, with email unique among employees, success feedback, and a return to the Employees list that shows the saved person.

**Architecture:** `EmployeeService` gains `getById`, `create` and `update`; the in-memory service keeps a private working copy of the seed for the life of the page and refuses a duplicate email with a typed `DuplicateEmailError` (design D2, D3). One shared, OnPush `EmployeeFormComponent` is used by two thin lazy route pages, `employees/new` and `employees/:id/edit` (D4). Plain validation and conversion rules live in Angular-free `employee-form-rules.ts` (ANG-04). After a save the page shows a snackbar and navigates to `/employees` with `{ savedEmployeeId }` in navigation state; the list opens the page holding that row and highlights it (D8).

**Tech Stack:** Angular 15.2 (standalone, OnPush, RxJS 7.8, Reactive Forms), Angular Material/CDK 15.2 (form field, input, select, datepicker, snack bar, button, table, paginator), Karma + Jasmine in headless Chrome, angular-eslint 15, Prettier.

**Spec:** `docs/specs/TKT-3-add-edit-employee-design.md`

**Project Context:** `my-first-project` has no `CLAUDE.md`, no `.claude/` folder and no stack file (`stack: []`); its rules come from its `README.md` and the TKT-1/TKT-2 designs. This plan follows them over the generic `design/` conventions where they differ: Angular 15 CLI file names (`*.component.ts`, `employee-form-rules.ts` rather than camelCase names), Karma + Jasmine, Observables + `async` pipe (no signals), and the Angular 15 security mitigations. The security conventions in `design/security/` are never relaxed.

## Global Constraints

- No new packages and no `package.json` change. Only modules already installed: `MatFormFieldModule`, `MatInputModule`, `MatSelectModule`, `MatDatepickerModule`, `MatNativeDateModule`, `MatSnackBarModule`, `MatButtonModule`, `MatTableModule`, `MatPaginatorModule` (`@angular/material` 15.2.9), `ReactiveFormsModule` (`@angular/forms`), `RouterLink` (`@angular/router`).
- Standalone components only; `changeDetection: ChangeDetectionStrategy.OnPush`; dependencies through `inject()`; Observables read with the `async` pipe (no signals); Angular 15 template syntax (`*ngIf`/`*ngFor`, no `@if`/`@for`, no self-closing component tags). Where a view needs a push after a programmatic change, call `ChangeDetectorRef.markForCheck()` in that handler — never drop OnPush.
- Security (Angular 15 exception, TKT-1 D1; design D12): employee data rendered by interpolation only; never `[innerHTML]` or `bypassSecurityTrust*`; no `console.*` call with employee data and no error logging; nothing written to `localStorage`/`sessionStorage`/IndexedDB/cookies; no `HttpClient`; only the numeric id travels in the route and navigation state, never a query parameter; only the seven fields are kept.
- Retention (DATA-03): added and edited employees live only in the in-memory service until the page reloads; `EMPLOYEE_SEED` is never mutated.
- Exact copy: pages `Add employee` / `Edit employee` (`<h1>`); buttons `Save`, `Cancel`, `Add employee`, `Edit`, `Go to Employees`; list column header `Actions`; labels `First name`, `Last name`, `Email`, `Department`, `Job title`, `Hire date` (hint `MM/DD/YYYY`), `Status`; field errors `Enter a first name`, `First name can be at most 50 characters`, `Enter a last name`, `Last name can be at most 50 characters`, `Enter an email`, `Enter a valid email, like name@example.com`, `Email can be at most 254 characters`, `Another employee already uses this email.`, `Choose a department`, `Enter a job title`, `Job title can be at most 100 characters`, `Enter a hire date`, `Enter a valid date`, `Choose a status`; snackbar `Employee added` / `Changes saved` (4 seconds); save failure `The employee couldn't be saved. Try again.` (`role="alert"`); load failure `The employee couldn't be loaded. Try again later.`; not found `Employee not found`.
- Values: departments `Engineering`, `Finance`, `People`, `Sales`; statuses `Active`, `On leave`, `Inactive` (labels from `statusLabel`), `Active` selected on Add; max lengths first/last name 50, job title 100, email 254; email pattern `^[^\s@]+@[^\s@]+\.[^\s@]+$` applied after trimming; every text value trimmed and a spaces-only value counts as empty; a new id is the highest existing id + 1; duplicate email = same after trimming, compared case-insensitively, on a different employee; list highlight lasts 3 seconds (steady background under `prefers-reduced-motion: reduce`); saved-row jump uses the default sort (Name A–Z) with empty search and filters and page size 5.
- Tests: Karma + Jasmine, no real waits (`fakeAsync`/`tick`/`flush` only), no calls outside the browser, fictional seed or `example.com` data only. Run one spec with `npm test -- --include=<spec path>`. DOM selectors for Material 15 are the MDC class names (`.mat-mdc-select-trigger`, `tr.mat-mdc-row`, `.mat-mdc-paginator-range-label`, `.mat-column-name`); if the installed version renders a different class, use the one it renders — never weaken an assertion.
- Component style budget is 4 kB per component (`angular.json`); keep component `.scss` files small.
- Commit messages follow Conventional Commits, scope the area touched (e.g. `feat(employees): …`). All file paths are relative to the repo root (`my-first-project`). Never edit anything under `docs/specs/` or `docs/plans/`.
- Gates before the last commit: `npm run lint`, `npm test`, `npm run build`, `npm run format:check` all pass (run `npx prettier --write <changed files>` to fix formatting).

## Review Focus

Inputs and conditions the design implies but its listed tests don't pin, most likely first:

1. Pressing Save twice on the same taken email without editing it — the duplicate error must show again the second time, not only the first. (Task 4)
2. An Edit URL id of `0`, `-1`, `1.5`, `1abc` or a number too large to be exact — shows "Employee not found" and never calls the service. (Task 2, Task 4)
3. Hire date text that isn't a date (`not a date`), and a date picked near midnight (`23:59` local) — "Enter a valid date" for the first; the second keeps its calendar day in the saved `YYYY-MM-DD`. (Task 2, Task 3)
4. On Edit, saving the person's own email in a different case (`MAYA.PATEL@example.com`) — allowed, saved, not flagged as a duplicate. (Task 1)
5. A new employee who sorts onto the last page (Zara Young, page 2 of 9) — the list opens on page 2 with her row highlighted; arriving from Cancel or with an unknown id opens page 1 with no highlight. (Task 5, Task 6)

## Repo map

| Order | Repo | Tasks | What changes |
|---|---|---|---|
| 1 | my-first-project | 1–6 | service contract + in-memory create/update/getById + typed errors; plain form rules and validators; shared employee form; Add and Edit pages and routes; Employees list Add button, Actions column and saved-row jump; end-to-end tests and README |

---

## Repo 1: my-first-project

### Task 1 [my-first-project]: Service contract, typed errors and in-memory create/update/getById

**Files:**
- Create: `src/app/core/employees/employee-errors.ts`
- Modify: `src/app/core/employees/employee.model.ts`
- Modify: `src/app/core/employees/employee.service.ts`
- Modify: `src/app/core/employees/in-memory-employee.service.ts`
- Modify (tests): `src/app/core/employees/in-memory-employee.service.spec.ts`
- Modify (stub only): `src/app/employees/employees-page.component.spec.ts`

**Interfaces:**
- Consumes: `Employee`, `EMPLOYEE_SEED` (existing).
- Produces:
  ```ts
  // employee.model.ts
  export type EmployeeDraft = Omit<Employee, 'id'>;
  // employee-errors.ts — fixed messages, no personal data, no constructor arguments
  export class DuplicateEmailError extends Error {}   // message 'Another employee already uses this email.'
  export class EmployeeNotFoundError extends Error {} // message 'Employee not found.'
  // employee.service.ts
  export abstract class EmployeeService {
    abstract getAll(): Observable<Employee[]>;
    abstract getById(id: number): Observable<Employee | null>;
    abstract create(draft: EmployeeDraft): Observable<Employee>;
    abstract update(id: number, draft: EmployeeDraft): Observable<Employee>;
  }
  ```
  Every method emits once, then completes, and emits copies. A rejected `create`/`update` changes nothing.

- [ ] **Step 1: Write the failing tests** in `in-memory-employee.service.spec.ts` (keep the four existing tests). Add a helper `draft(overrides?: Partial<EmployeeDraft>): EmployeeDraft` returning `{ firstName: 'Zara', lastName: 'Young', email: 'zara.young@example.com', department: 'Finance', jobTitle: 'Accountant', hireDate: '2024-05-06', status: 'active', ...overrides }` and `failure(obs)` returning `firstValueFrom(obs).then(() => null, (e) => e)`. Tests, each with its assertions:
  - `create returns the draft with id 9 and getAll then lists nine employees including it` — `created.id === 9`, `created.email === 'zara.young@example.com'`, `(await emissions(service))[0].length === 9`.
  - `create gives each new employee the highest id plus one` — ids `9` then `10`.
  - `create refuses a duplicate email — exact, different case, and with surrounding spaces — with DuplicateEmailError and changes nothing` — for `'maya.patel@example.com'`, `'MAYA.Patel@Example.com'`, `'  maya.patel@example.com '`: `await failure(service.create(draft({ email })))` is `instanceof DuplicateEmailError`, and `getAll` still has 8.
  - `update replaces the record and getAll shows the new value` — `update(1, draft({ jobTitle: 'Principal Engineer', email: 'maya.patel@example.com' }))` returns `{ id: 1, jobTitle: 'Principal Engineer', … }`; `getById(1)` shows it.
  - `update allows the employee's own email, even in another case` — `update(1, draft({ email: 'MAYA.PATEL@example.com' }))` succeeds. (Review Focus 4)
  - `update refuses another employee's email with DuplicateEmailError and changes nothing` — `update(1, draft({ email: 'liam.chen@example.com' }))`; `getById(1)` still has `maya.patel@example.com`.
  - `update of an unknown id errors with EmployeeNotFoundError` — `update(99, draft())`.
  - `getById returns a copy, or null when no employee has the id` — `getById(1)` equals `EMPLOYEE_SEED[0]` but `!== EMPLOYEE_SEED[0]`; `getById(99)` emits `null`.
  - `changing a returned or submitted object never changes the store` — mutate the object returned by `create`, by `getById`, and the `draft` passed to `create`; `getById` for each still shows the original values.
  - `EMPLOYEE_SEED is unchanged after creates and updates` — `EMPLOYEE_SEED.length === 8` and `EMPLOYEE_SEED[0].jobTitle === 'Software Engineer'` (the seed's current value for id 1).
  - `getById, create and update each emit once and complete` — `toArray()` on each gives a one-element array.
  - `the error classes carry fixed messages and their own names` — `new DuplicateEmailError().message === 'Another employee already uses this email.'`, `.name === 'DuplicateEmailError'`; `new EmployeeNotFoundError().message === 'Employee not found.'`, `.name === 'EmployeeNotFoundError'`.

- [ ] **Step 2: Run the test to verify it fails**

  Run: `npm test -- --include=src/app/core/employees/in-memory-employee.service.spec.ts`
  Expected: compile FAIL (`EmployeeDraft`, `employee-errors`, `getById`/`create`/`update` do not exist).

- [ ] **Step 3: Implement the contract, the errors and the service.**
  - Add `EmployeeDraft` to `employee.model.ts`; add the three abstract methods (with one-line doc comments from the design's Interfaces block) to `employee.service.ts`.
  - `employee-errors.ts`: each class extends `Error`, calls `super(<fixed message>)` and sets `this.name` to its class name.
  - `InMemoryEmployeeService`: a `private readonly employees: Employee[] = EMPLOYEE_SEED.map((e) => ({ ...e }))` working list created once per service instance; every method wraps its work in `defer(() => …)`; `getAll` returns copies of the working list; `getById` returns a copy or `null`; `create` and `update` share a private `hasEmail(email: string, exceptId?: number): boolean` comparing `email.trim().toLowerCase()` with each other employee's stored email the same way, and return `throwError(() => new DuplicateEmailError())` (or `EmployeeNotFoundError` for an unknown id on `update`, checked before the email) without touching the list; `create` stores a copy with `id = max(ids) + 1` (`1` for an empty list) and returns a copy; `update` replaces the record keeping its id and returns a copy.
  - In `employees-page.component.spec.ts`, replace the typed stub `const service: EmployeeService = { getAll: () => employees$ }` with one that implements the full contract: `getAll: () => employees$` plus `getById`, `create` and `update` each returning `throwError(() => new Error('not used'))`. No other change to that file in this task (the abstract class would otherwise stop it compiling).

- [ ] **Step 4: Run the tests to verify they pass**

  Run: `npm test` then `npm run lint`
  Expected: the whole suite PASSES (the existing list, routes and shell specs included) and lint is clean.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/core/employees src/app/employees/employees-page.component.spec.ts
  git commit -m "feat(employees): add getById, create and update with unique email to the employee service"
  ```

### Task 2 [my-first-project]: Plain form rules and validators

**Files:**
- Create: `src/app/employees/employee-form-rules.ts`
- Create: `src/app/employees/employee-form-validators.ts`
- Test: `src/app/employees/employee-form-rules.spec.ts`
- Test: `src/app/employees/employee-form-validators.spec.ts`

**Interfaces:**
- Consumes: `EmployeeDraft`, `EmployeeStatus` from `src/app/core/employees/employee.model.ts`.
- Produces — `employee-form-rules.ts` (no Angular imports):
  ```ts
  export const EMPLOYEE_DEPARTMENTS: readonly string[]; // ['Engineering', 'Finance', 'People', 'Sales']
  export const FIRST_NAME_MAX_LENGTH = 50;
  export const LAST_NAME_MAX_LENGTH = 50;
  export const JOB_TITLE_MAX_LENGTH = 100;
  export const EMAIL_MAX_LENGTH = 254;
  export interface EmployeeFormValue {
    firstName: string; lastName: string; email: string; department: string;
    jobTitle: string; hireDate: Date; status: EmployeeStatus;
  }
  export function isBlank(value: string | null | undefined): boolean;   // null, undefined, '' or only whitespace
  export function isValidEmail(value: string): boolean;                 // trims, then the D5 pattern
  export function toIsoDate(date: Date): string;                        // 'YYYY-MM-DD' from LOCAL date parts
  export function fromIsoDate(iso: string): Date;                       // local midnight of that day
  export function toEmployeeDraft(value: EmployeeFormValue): EmployeeDraft; // trims every text value, hireDate via toIsoDate
  export function parseEmployeeId(param: string | null): number | null;    // positive whole number as plain digits, else null
  ```
- Produces — `employee-form-validators.ts` (the thin Angular wrappers; each error key matches what the form template tests with `hasError`):
  ```ts
  export const requiredAfterTrim: ValidatorFn;                 // blank → { required: true }
  export function maxLengthAfterTrim(max: number): ValidatorFn; // trimmed length > max → { maxlength: { requiredLength: max, actualLength: n } }
  export const emailFormat: ValidatorFn;                       // non-blank and not isValidEmail → { emailFormat: true }; blank → null
  ```

- [ ] **Step 1: Write the failing tests.**
  - `employee-form-rules.spec.ts`:
    - `isBlank` — `null`, `undefined`, `''`, `'   '`, `'\t\n'` are blank; `'a'` and `' a '` are not.
    - `isValidEmail` — true for `'a.b@example.com'`, `'  a.b@example.com  '`; false for `'a@b'`, `'a b@example.com'`, `'@example.com'`, `'a@example.'`, `'a@@example.com'`, `''`.
    - `toIsoDate`/`fromIsoDate` — `toIsoDate(new Date(2024, 0, 31, 23, 59, 59)) === '2024-01-31'`; `toIsoDate(new Date(2024, 0, 1, 0, 0, 1)) === '2024-01-01'`; `toIsoDate(new Date(2024, 8, 5)) === '2024-09-05'` (zero-padded); `fromIsoDate('2024-03-05')` has `getFullYear() 2024`, `getMonth() 2`, `getDate() 5`, `getHours() 0`; `toIsoDate(fromIsoDate(x)) === x` for `'2024-02-29'` and `'2030-12-31'`. (Review Focus 3)
    - `toEmployeeDraft` — given `{ firstName: '  Zara ', lastName: ' Young', email: ' Zara.Young@Example.com ', department: 'Finance', jobTitle: ' Accountant  ', hireDate: new Date(2024, 4, 6), status: 'active' }` returns `{ firstName: 'Zara', lastName: 'Young', email: 'Zara.Young@Example.com', department: 'Finance', jobTitle: 'Accountant', hireDate: '2024-05-06', status: 'active' }` (email keeps its case) and has no `id` key.
    - `parseEmployeeId` — `'1' → 1`, `'42' → 42`; `null` for `null`, `''`, `'0'`, `'-1'`, `'1.5'`, `'1abc'`, `' 1'`, `'01'`, `'1e3'`, `'9007199254740993'`. (Review Focus 2)
    - Constants: `EMPLOYEE_DEPARTMENTS` equals the four names in order; lengths are 50/50/100/254.
  - `employee-form-validators.spec.ts` (call the validators with `new FormControl(value)`):
    - `requiredAfterTrim` — `''`, `'   '`, `null` → `{ required: true }`; `' a '` → `null`.
    - `maxLengthAfterTrim(50)` — 50 characters → `null`; 51 → `{ maxlength: { requiredLength: 50, actualLength: 51 } }`; 50 characters padded with spaces → `null`.
    - `emailFormat` — `''` and `'   '` → `null` (required handles blank); `'a@b'` → `{ emailFormat: true }`; `'a.b@example.com'` → `null`.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npm test -- --include=src/app/employees/employee-form-rules.spec.ts --include=src/app/employees/employee-form-validators.spec.ts`
  Expected: compile FAIL (modules do not exist).

- [ ] **Step 3: Implement both files.** `isValidEmail` tests the exact pattern `^[^\s@]+@[^\s@]+\.[^\s@]+$` on the trimmed value. `toIsoDate` pads month and day with `padStart` from `getFullYear()/getMonth()/getDate()` — never `toISOString()` (it shifts to UTC). `fromIsoDate` splits the string and calls `new Date(year, month - 1, day)`. `parseEmployeeId` accepts only `/^[1-9]\d*$/` and returns `null` when `Number.isSafeInteger(Number(param))` is false. The validators call the rules and return the error objects above.

- [ ] **Step 4: Run the tests to verify they pass**

  Run: same command as Step 2.
  Expected: PASS.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/employees/employee-form-rules.ts src/app/employees/employee-form-rules.spec.ts src/app/employees/employee-form-validators.ts src/app/employees/employee-form-validators.spec.ts
  git commit -m "feat(employees): add plain employee form rules and validators"
  ```

### Task 3 [my-first-project]: Shared `EmployeeFormComponent`

**Files:**
- Create: `src/app/employees/employee-form.component.ts`
- Create: `src/app/employees/employee-form.component.html`
- Create: `src/app/employees/employee-form.component.scss`
- Test: `src/app/employees/employee-form.component.spec.ts`

**Interfaces:**
- Consumes: Task 2's rules and validators; `EmployeeDraft`, `EmployeeStatus`; `EMPLOYEE_STATUSES` and `statusLabel` from `src/app/employees/employee-list-rules.ts`.
- Produces — `export class EmployeeFormComponent` (selector `app-employee-form`, standalone, OnPush):
  ```ts
  @Input() employee: EmployeeDraft | null = null; // null → Add (Status 'active', others empty); set → pre-filled
  @Input() isSaving = false;                      // Save disabled while true
  @Input() isDuplicateEmail = false;              // true → Email shows 'Another employee already uses this email.'
  @Output() save = new EventEmitter<EmployeeDraft>();
  @Output() cancel = new EventEmitter<void>();
  readonly form: FormGroup;                       // public so page tests can set values: controls firstName, lastName, email, department, jobTitle, hireDate (Date | null), status
  ```

- [ ] **Step 1: Write the failing tests** (`provideNoopAnimations()`; create with `TestBed.createComponent`, change inputs with `fixture.componentRef.setInput(...)` so `ngOnChanges` runs; read errors from `mat-error` text under each field's `mat-form-field`):
  - `AC1: Save with every required field empty shows each error, emits nothing and focuses the first invalid field` — blank out the form, click `button[type=submit]`; the errors read `Enter a first name`, `Enter a last name`, `Enter an email`, `Choose a department`, `Enter a job title`, `Enter a hire date` (Status already holds Active); the `save` spy was not called; `document.activeElement` is the First name input.
  - `AC2: an invalid email shows the format error and Save emits nothing` — Email `'not-an-email'`, other fields valid → `Enter a valid email, like name@example.com`, no emit.
  - `spaces-only text counts as empty` — First name `'   '` → `Enter a first name`.
  - `max lengths` — first name 50 characters valid, 51 → `First name can be at most 50 characters`; likewise last name 50/51, job title 100/101, email 254/255 (build the long email as `'a'.repeat(n - 12) + '@example.com'` so only length is wrong) → `Email can be at most 254 characters`.
  - `Status starts as Active when employee is null and Department, names and email are empty`.
  - `AC4: a given employee pre-fills every field` — `setInput('employee', maya draft)`: the control values equal Maya's, `hireDate` is `fromIsoDate('2019-03-11')`, and the visible inputs show the first name, last name, email, job title.
  - `a hire date that isn't a date shows "Enter a valid date"` — type `'not a date'` into the Hire date input and dispatch `input`; error text is `Enter a valid date`; Save emits nothing. (Review Focus 3)
  - `isDuplicateEmail shows the duplicate error under Email and clears when Email changes` — `setInput('isDuplicateEmail', true)` → `Another employee already uses this email.`; then change the Email value → the message disappears.
  - `a valid Save emits the trimmed draft with hireDate as YYYY-MM-DD` — set `' Zara '`, `' Young '`, `' zara.young@example.com '`, Finance, `' Accountant '`, `new Date(2024, 4, 6, 23, 59)`, `'on-leave'` → the `save` spy receives `{ firstName: 'Zara', lastName: 'Young', email: 'zara.young@example.com', department: 'Finance', jobTitle: 'Accountant', hireDate: '2024-05-06', status: 'on-leave' }`.
  - `Save is disabled while isSaving and a submit does nothing` — `setInput('isSaving', true)` → the Save button is `disabled`; calling the submit handler emits nothing.
  - `Cancel emits cancel without validating` — empty form, click Cancel → `cancel` emitted once, no errors shown, `save` not emitted.
  - `the form is reachable: every field has a visible label, errors are linked to their field` — each `mat-form-field` has a `mat-label` with the exact copy; an invalid field's input has `aria-describedby` pointing at an element containing its `mat-error`; the Department and Status selects list exactly the four departments and the three status labels.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npm test -- --include=src/app/employees/employee-form.component.spec.ts`
  Expected: compile FAIL (component does not exist).

- [ ] **Step 3: Implement the component.**
  - Imports: `NgIf`, `NgFor`, `ReactiveFormsModule`, `MatFormFieldModule`, `MatInputModule`, `MatSelectModule`, `MatDatepickerModule`, `MatNativeDateModule`, `MatButtonModule`.
  - `form`: a typed `FormGroup` with seven non-nullable controls; text controls use `requiredAfterTrim` plus `maxLengthAfterTrim(<limit>)`; Email also `emailFormat`; Department and Status `Validators.required`; Hire date `Validators.required` with a `Date | null` value (the datepicker adds its own parse error). Initial values: empty strings, `status: 'active'`, `hireDate: null`.
  - `ngOnChanges`: when `employee` is set, `form.reset` to its values (`hireDate: fromIsoDate(...)`); when it is `null`, leave the defaults. When `isDuplicateEmail` becomes true, mark Email touched and `setErrors({ ...email.errors, duplicateEmail: true })`. Changing Email's value re-runs its validators, which drops `duplicateEmail`.
  - `onSubmit()`: return when `isSaving`; if the form is invalid, `form.markAllAsTouched()` and focus the first element matching `[formControlName].ng-invalid` inside the host (DOM order is field order); otherwise emit `toEmployeeDraft({ ...form.getRawValue(), hireDate })` after narrowing `hireDate` to a `Date`.
  - Template: `<form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate>`; fields in the design's order; Email `type="email" autocomplete="off"`; text inputs `matInput`; Department and Status `mat-select` over `departments` and `EMPLOYEE_STATUSES` (label via `statusLabel`); Hire date `matInput [matDatepicker]` with a `mat-datepicker-toggle` and `mat-hint` `MM/DD/YYYY`; one `mat-error` per error key, in the order required, format, max length, duplicate; buttons `Save` (`type="submit"`, `mat-flat-button`, `[disabled]="isSaving"`) and `Cancel` (`type="button"`, `mat-button`, `(click)="cancel.emit()"`). `.scss`: a single-column form with `mat-form-field { width: 100% }` and a row for the two buttons.
  - The output name `cancel` is the design's contract. If `npm run lint` reports `@angular-eslint/no-output-native` for it, keep the name and add `// eslint-disable-next-line @angular-eslint/no-output-native -- the design (D4) names this output "cancel"` on that line.

- [ ] **Step 4: Run the tests to verify they pass**

  Run: `npm test -- --include=src/app/employees/employee-form.component.spec.ts` then `npm run lint`
  Expected: PASS; lint clean (accessibility rules included).

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/employees/employee-form.component.ts src/app/employees/employee-form.component.html src/app/employees/employee-form.component.scss src/app/employees/employee-form.component.spec.ts
  git commit -m "feat(employees): add the shared validated employee form"
  ```

### Task 4 [my-first-project]: Add and Edit pages and their routes

**Files:**
- Create: `src/app/employees/add-employee-page.component.ts`, `src/app/employees/add-employee-page.component.html`
- Create: `src/app/employees/edit-employee-page.component.ts`, `src/app/employees/edit-employee-page.component.html`
- Modify: `src/app/app.routes.ts`
- Test: `src/app/employees/add-employee-page.component.spec.ts`
- Test: `src/app/employees/edit-employee-page.component.spec.ts`
- Modify (tests): `src/app/app.routes.spec.ts`

**Interfaces:**
- Consumes: `EmployeeService` (`create`, `update`, `getById`), `DuplicateEmailError`, `EmployeeNotFoundError`, `EmployeeDraft`, `parseEmployeeId`, `EmployeeFormComponent` (inputs/outputs from Task 3), `MatSnackBar`, `Router`, `ActivatedRoute`, `ChangeDetectorRef`.
- Produces:
  ```ts
  export class AddEmployeePageComponent   // selector app-add-employee-page, route 'employees/new', title 'Add employee'
  export class EditEmployeePageComponent  // selector app-edit-employee-page, route 'employees/:id/edit', title 'Edit employee'
  // Both navigate on success with: router.navigate(['/employees'], { state: { savedEmployeeId: <saved.id> } })
  // and on Cancel with:            router.navigate(['/employees'])
  ```
  The routes are lazy: `{ path: 'employees/new', title: 'Add employee', loadComponent: () => import('./employees/add-employee-page.component').then((m) => m.AddEmployeePageComponent) }` and `{ path: 'employees/:id/edit', title: 'Edit employee', loadComponent: … EditEmployeePageComponent }`, both placed before the `**` route and after `employees`.

- [ ] **Step 1: Write the failing tests.** Common setup: `provideNoopAnimations()`, `provideRouter([])`, a stub `EmployeeService` per test (a `Subject`/`of`/`throwError` per case), `spyOn(TestBed.inject(Router), 'navigate').and.resolveTo(true)`; fill the form through `fixture.debugElement.query(By.directive(EmployeeFormComponent)).componentInstance.form.setValue({...})` then click `button[type=submit]`; assert the snack bar from the rendered text in `document.body` (`simple-snack-bar`/`.mdc-snackbar__label`, whichever Material 15 renders) and `flush()` its 4-second timer.
  - Add page (`add-employee-page.component.spec.ts`):
    - `shows the heading "Add employee" and an empty form with Status Active`.
    - `AC3: a valid Save calls create with the draft, shows "Employee added" and navigates to /employees with { savedEmployeeId }` — `create` returns `of({ id: 9, ...draft })`; `navigate` called with `(['/employees'], { state: { savedEmployeeId: 9 } })`.
    - `AC6: DuplicateEmailError shows the duplicate error under Email, does not navigate and keeps the typed values`.
    - `a second Save with the same taken email shows the duplicate error again` — click Save twice without touching Email; the error text is present after each click and `create` was called twice. (Review Focus 1)
    - `another error shows "The employee couldn't be saved. Try again." in a role=alert element, keeps the values and re-enables Save`.
    - `Save is disabled while create is pending` — `create` returns a `Subject`; the Save button is disabled until it errors.
    - `Cancel navigates to /employees without calling create`.
  - Edit page (`edit-employee-page.component.spec.ts`; provide `ActivatedRoute` as `{ provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } }`):
    - `AC4: the form is pre-filled from getById` — `getById` returns Maya; heading `Edit employee`; First name input value `Maya`, Email `maya.patel@example.com`.
    - `AC5: Save calls update(1, draft), shows "Changes saved" and navigates with { savedEmployeeId: 1 }` — change Job title to `Principal Engineer` first; assert `update` received `(1, jasmine.objectContaining({ jobTitle: 'Principal Engineer' }))`.
    - `DuplicateEmailError shows the duplicate error and does not navigate`.
    - `EmployeeNotFoundError or any other error from update shows the generic save message`.
    - `getById returning null shows "Employee not found" with a "Go to Employees" link to /employees and no form`.
    - `an id that is not a positive whole number ("abc", "0", "-1", "1.5", "99999999999999999999") shows "Employee not found" and never calls getById` (loop over the values, one `ActivatedRoute` each). (Review Focus 2)
    - `a getById error shows "The employee couldn't be loaded. Try again later." in a role=alert element and no form`.
    - `Cancel navigates to /employees without calling update`.
  - `app.routes.spec.ts` (extend the existing file; keep every existing test): `/employees/new` → heading `Add employee` and `Title.getTitle() === 'Add employee | Employee Management'`; `/employees/1/edit` → heading `Edit employee` and title `Edit employee | Employee Management`; `/employees/123` (the existing nested-path test, unchanged) and `/employees/1/edit/extra` still show `Page not found`.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npm test -- --include=src/app/employees/add-employee-page.component.spec.ts --include=src/app/employees/edit-employee-page.component.spec.ts --include=src/app/app.routes.spec.ts`
  Expected: compile FAIL (pages do not exist), then, once stubs compile, route tests FAIL.

- [ ] **Step 3: Implement the pages and routes.**
  - Add page: state fields `isSaving`, `isDuplicateEmail`, `hasSaveError` (all `false`). `onSave(draft)`: set `isDuplicateEmail = false; hasSaveError = false; isSaving = true` and call `cdr.detectChanges()` **before** calling `create` — this is what makes a repeated duplicate on an unchanged email reach the form as a fresh `false → true` input change. On `next`: open the snackbar (`'Employee added'`, `{ duration: 4000 }`) and navigate with the saved id. On `error`: `isSaving = false`, then `error instanceof DuplicateEmailError ? isDuplicateEmail = true : hasSaveError = true`, then `cdr.markForCheck()`. Never log the error. Template: `<h1>`, the alert paragraph under `*ngIf="hasSaveError"`, and the form with `[employee]="null"`.
  - Edit page: read the id once with `parseEmployeeId(inject(ActivatedRoute).snapshot.paramMap.get('id'))` (the Edit page is never re-entered with another id from inside the app, so the snapshot is enough). `view$` is `Observable<{ status: 'loaded'; employee: Employee } | { status: 'not-found' } | { status: 'error' }>`: an invalid id → `of({ status: 'not-found' })` without calling the service; otherwise `getById(id)` mapped (`null` → not-found) with `catchError` → `error`. Template switches on `view.status` with `*ngIf`; the not-found view has `<a routerLink="/employees">Go to Employees</a>`; the form view passes `[employee]="view.employee"`. `onSave` mirrors the Add page with `update(id, draft)` and the snackbar `'Changes saved'`; `EmployeeNotFoundError` is treated as the generic save error.
  - Both components import `NgIf`, `AsyncPipe` (Edit), `RouterLink` (Edit), `MatSnackBarModule`, `EmployeeFormComponent`.

- [ ] **Step 4: Run the tests to verify they pass**

  Run: same command as Step 2, then `npm test` and `npm run lint`
  Expected: PASS; the whole suite still passes.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/employees/add-employee-page.component.ts src/app/employees/add-employee-page.component.html src/app/employees/add-employee-page.component.spec.ts src/app/employees/edit-employee-page.component.ts src/app/employees/edit-employee-page.component.html src/app/employees/edit-employee-page.component.spec.ts src/app/app.routes.ts src/app/app.routes.spec.ts
  git commit -m "feat(employees): add the Add and Edit employee pages and routes"
  ```

### Task 5 [my-first-project]: Employees list — Add button, Actions column, saved-row jump and highlight

**Files:**
- Modify: `src/app/employees/employee-list-rules.ts`, `src/app/employees/employee-list-rules.spec.ts`
- Modify: `src/app/employees/employees-page.component.ts`, `.html`, `.scss`
- Modify (tests): `src/app/employees/employees-page.component.spec.ts`

**Interfaces:**
- Consumes: `Router` (`getCurrentNavigation()`), `RouterLink`, `MatButtonModule`, `sortEmployees`, `DEFAULT_SORT_OPTION`, `DEFAULT_PAGE_SIZE`.
- Produces (in `employee-list-rules.ts`, no Angular imports):
  ```ts
  /** The id from navigation state shaped { savedEmployeeId: <positive whole number> }, else null. */
  export function savedEmployeeIdFrom(state: unknown): number | null;
  /** Zero-based page of the employee in the default order (Name A–Z) for the page size, or null when absent. */
  export function pageIndexOfEmployee(employees: readonly Employee[], employeeId: number, pageSize: number): number | null;
  ```
  `EmployeesPageComponent` gains: `displayedColumns` ending in `'actions'`; `savedEmployeeId: number | null` read once at construction; a `saved-row` class on the matching row.

- [ ] **Step 1: Write the failing tests.**
  - `employee-list-rules.spec.ts`: `savedEmployeeIdFrom({ savedEmployeeId: 6 }) === 6`; `null` for `null`, `undefined`, `{}`, `{ savedEmployeeId: '6' }`, `{ savedEmployeeId: 0 }`, `{ savedEmployeeId: 1.5 }`, `{ savedEmployeeId: -2 }`, `'x'`; extra keys such as `navigationId` are ignored (`{ navigationId: 3, savedEmployeeId: 6 } → 6`). `pageIndexOfEmployee(seed, id, 5)`: Aisha Khan, Ethan Brown, Liam Chen, Lucas Martin and Maya Patel → `0`; Noah Williams, Olivia Garcia and Sofia Rossi → `1` (use `EMPLOYEE_SEED` to look ids up by first name); unknown id → `null`; page size 3 puts Lucas Martin on page `1`.
  - `employees-page.component.spec.ts`: add `provideRouter([])` to `createPage`'s providers (routerLink needs it) and change what the existing tests expect:
    - the headers are now `['Name', 'Email', 'Department', 'Job title', 'Status', 'Actions']`, and the first row's cells end with a sixth cell containing `Edit` (update `AC1` accordingly).
    - `shows an "Add employee" link to /employees/new with the loaded list` — `a` with text `Add employee`, `getAttribute('href') === '/employees/new'`; not shown in the load-error case.
    - `every row has an Edit link to /employees/<id>/edit labelled "Edit <first> <last>"` — first row: `href '/employees/5/edit'` for Aisha Khan (id from the seed), `aria-label 'Edit Aisha Khan'`.
    - `arriving with the id of an employee on page 2 opens page 2 with that row highlighted` — before creating the page call `history.replaceState({ savedEmployeeId: <Sofia Rossi's id> }, '')` and reset it with `history.replaceState(null, '')` in `afterEach`; range label `6 – 8 of 8`; exactly one row carries class `saved-row` and its name cell is `Sofia Rossi`.
    - `arriving with an id on page 1 highlights that row on page 1`.
    - `an unknown saved id opens page 1 with no highlighted row`, and `no navigation state opens page 1 with no highlighted row` — `rangeLabel` `1 – 5 of 8`, `querySelector('.saved-row')` is `null`.
    - `after the jump, changing the search returns to page 1 as before` — still `1 – 5 of 8` after `searchFor(fixture, 'example')`.

- [ ] **Step 2: Run the tests to verify they fail**

  Run: `npm test -- --include=src/app/employees/employee-list-rules.spec.ts --include=src/app/employees/employees-page.component.spec.ts`
  Expected: FAIL (missing functions; header and row expectations differ).

- [ ] **Step 3: Implement.**
  - Rules: implement the two functions; `pageIndexOfEmployee` sorts with `sortEmployees(employees, DEFAULT_SORT_OPTION)`, finds the index and returns `Math.floor(index / pageSize)`.
  - Component: import `RouterLink`, `MatButtonModule`; `displayedColumns` gets `'actions'` last. Read the id once in the constructor: `const navigation = inject(Router).getCurrentNavigation();` then `savedEmployeeIdFrom(navigation ? navigation.extras.state : history.state)` — `history.state` is used **only when there is no current navigation**, so a browser reload or Back to `/employees` does not re-highlight an old save. The end-to-end test in Task 6 proves the `getCurrentNavigation()` path with a real router. In the `paginator` ViewChild setter, when a paginator arrives and `savedEmployeeId` is set, compute `pageIndexOfEmployee(this.dataSource.data, savedEmployeeId, DEFAULT_PAGE_SIZE)` and, if not `null`, set `paginator.pageIndex` to it and call `ChangeDetectorRef.markForCheck()` (do this once; filters and sort start empty/default so the data-source order equals the default order). If the range label doesn't refresh in the test, defer the assignment one microtask — never weaken the assertion.
  - Template: an `<a mat-flat-button routerLink="/employees/new">Add employee</a>` above the controls inside the loaded view; a new `actions` column (`<th mat-header-cell *matHeaderCellDef scope="col">Actions</th>`, and per row `<a mat-button [routerLink]="['/employees', employee.id, 'edit']" [attr.aria-label]="'Edit ' + employee.firstName + ' ' + employee.lastName">Edit</a>`); the row definition becomes `<tr mat-row *matRowDef="let row; columns: displayedColumns" [class.saved-row]="row.id === savedEmployeeId"></tr>`.
  - `.scss`: `@keyframes saved-row-fade` from a pale yellow `background-color` to `transparent`; `tr.saved-row td { animation: saved-row-fade 3s ease-out; }` with a selector specific enough to override `.mat-column-name { background: #fff }` so the sticky Name cell fades too; `@media (prefers-reduced-motion: reduce) { tr.saved-row td { animation: none; background-color: <the same pale yellow>; } }`. Keep it well under the 4 kB component style budget.

- [ ] **Step 4: Run the tests to verify they pass**

  Run: `npm test` then `npm run lint` and `npm run build`
  Expected: PASS; lint clean; the production build stays inside the style budget.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/employees/employee-list-rules.ts src/app/employees/employee-list-rules.spec.ts src/app/employees/employees-page.component.ts src/app/employees/employees-page.component.html src/app/employees/employees-page.component.scss src/app/employees/employees-page.component.spec.ts
  git commit -m "feat(employees): add Add button, Actions column and saved-row jump to the list"
  ```

### Task 6 [my-first-project]: End-to-end tests, README and final gates

**Files:**
- Create: `src/app/employees/employee-add-edit.e2e.spec.ts`
- Modify: `README.md`

**Interfaces:**
- Consumes: everything above, through the real `appConfig` providers and `RouterTestingHarness` (same pattern as `app.routes.spec.ts`); `EmployeeFormComponent.form` to fill values.
- Produces: no new code interfaces.

- [ ] **Step 1: Write the end-to-end tests** (these should pass as soon as they're written, because Tasks 1–5 are done; if one fails, fix the cause in the owning task's code, not the test). Setup: `TestBed.configureTestingModule({ providers: appConfig.providers })`, `harness = await RouterTestingHarness.create()`, a helper `fillAndSave(values)` that finds `EmployeeFormComponent` with `harness.routeDebugElement!.query(By.directive(EmployeeFormComponent))`, calls `form.setValue(...)`, clicks `button[type=submit]`, then `await harness.fixture.whenStable()` and `harness.detectChanges()`:
  - `AC3: adding Zara Young returns to the list on page 2, shows her and highlights her row` — `/employees/new`, save `{ firstName: 'Zara', lastName: 'Young', email: 'zara.young@example.com', department: 'Finance', jobTitle: 'Accountant', hireDate: new Date(2024, 4, 6), status: 'active' }`; `Router.url === '/employees'`; the page range label is `6 – 9 of 9`; the row with class `saved-row` has name `Zara Young`; the URL contains no personal data and no query string.
  - `AC5: editing Maya Patel's job title shows the new title in the list` — `/employees/1/edit` pre-filled; set Job title `Principal Engineer`, Save; back on `/employees`, the row `Maya Patel` shows `Principal Engineer` and carries `saved-row`.
  - `AC6: adding with an existing email in another case shows the duplicate error and leaves the list unchanged` — save with `MAYA.PATEL@example.com`; `Router.url` is still `/employees/new`, the page shows `Another employee already uses this email.`; navigating to `/employees` shows `8` in the range label (`1 – 5 of 8`).
  - `Cancel leaves the list unchanged on page 1 with no highlight` — open `/employees/new`, click Cancel → `/employees`, `1 – 5 of 8`, no `.saved-row`.
  - `an unknown Edit id shows "Employee not found"` — `/employees/999/edit` → text `Employee not found` and a `Go to Employees` link.
  - `no browser storage is written` — after the add test's save, `localStorage.length === 0 && sessionStorage.length === 0` (clear both in `beforeEach` first).

- [ ] **Step 2: Run the end-to-end tests**

  Run: `npm test -- --include=src/app/employees/employee-add-edit.e2e.spec.ts`
  Expected: PASS.

- [ ] **Step 3: Update `README.md`.** Change the opening paragraph so it no longer says "Nothing is saved": employees can be added and edited, and changes last until the page is reloaded (nothing is written to browser storage; the 8 sample employees return on reload). Under "Employees page" add the Add employee button, the per-row Edit button in the Actions column, and the jump to (and brief highlight of) the saved employee's row. Add a short "Add and edit an employee" section: the two pages and routes (`/employees/new`, `/employees/:id/edit`), the seven fields and their rules (required, trimmed, max lengths, email format, fixed department list, hire date past or future), the duplicate-email rule (case-insensitive, checked on Save), Cancel without a prompt, and "Employee not found" for an unknown Edit id. Extend "Layout of `src/app/`" with the new files in `core/employees/` (`employee-errors.ts`) and `employees/` (form rules and validators, `employee-form`, add and edit pages). In "Swapping the data source" replace the single-method description with the four-method contract (`getAll`, `getById`, `create`, `update`) and what a backend must do: duplicate email → HTTP 409 mapped to `DuplicateEmailError`, unknown id → 404 mapped to `null` from `getById` and `EmployeeNotFoundError` from `update`, and a unique constraint on email.

- [ ] **Step 4: Run every gate**

  Run: `npm run lint`, `npm test`, `npm run build`, `npm run format:check`
  Expected: all four PASS. Fix formatting with `npx prettier --write <files>` and re-run.

- [ ] **Step 5: Commit**

  ```bash
  git add src/app/employees/employee-add-edit.e2e.spec.ts README.md
  git commit -m "test(employees): add end-to-end tests for add and edit; document the new pages"
  ```
