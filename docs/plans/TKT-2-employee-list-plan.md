# Employee list (view, search and filter) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the placeholder Employees page with a table of employees (Name, Email, Department, Job title, Status) that can be searched, filtered by department and status, sorted by name or hire date, and paged, with a "No employees found" state and a load-error message.

**Architecture:** The page reads every employee once through the unchanged `EmployeeService.getAll()` and hands them to an Angular Material `MatTableDataSource<Employee>`, which filters, sorts and pages in the browser (design D1, an approved override of the org rule against in-memory filtering). All matching, sorting and labelling rules live in a plain, Angular-free file next to the page (`employee-list-rules.ts`), plugged into the data source's `filterPredicate` and `sortData`. A single `MatSort` holds the current sort; the Name header and the "Sort by" menu both drive it and both follow it.

**Tech Stack:** Angular 15.2 (standalone, OnPush, RxJS 7.8, Reactive Forms), Angular Material/CDK 15.2 (table, sort, paginator, form field, input, select), Karma + Jasmine in headless Chrome, angular-eslint 15, Prettier.

**Spec:** `docs/specs/TKT-2-employee-list-design.md`

**Project Context:** `my-first-project` has no `CLAUDE.md`, no `.claude/` folder and no stack file (`stack: []`); its rules come from its `README.md` and the TKT-1 design (`docs/specs/TKT-1-employee-app-shell-design.md`, D1–D4 and Error handling). This plan follows them over the generic `design/` conventions where they differ: Angular 15 CLI file names (`*.component.ts`, `employee-list-rules.ts` rather than camelCase), Karma + Jasmine, Observables + `async` pipe (no signals), and the Angular 15 security mitigations. The design's D1 override of the architecture convention "Loading an entire table/collection into memory to filter in code" is approved for this ticket and is not a finding.

## Global Constraints

- No new packages and no `package.json` change. Only already-installed modules: `MatTableModule`, `MatSortModule`, `MatPaginatorModule`, `MatFormFieldModule`, `MatInputModule`, `MatSelectModule` (from `@angular/material` 15.2.9) and `ReactiveFormsModule` (`@angular/forms`).
- `EmployeeService`, `InMemoryEmployeeService`, `EMPLOYEE_SEED` and the `Employee` model are not changed. The seed stays at 8 employees.
- Standalone components only; `changeDetection: ChangeDetectionStrategy.OnPush`; dependencies through `inject()`; state as Observables read with the `async` pipe; Angular 15 template syntax (`*ngIf`/`*ngFor`, no `@if`/`@for`, no self-closing component tags). If a view doesn't refresh after a programmatic change, add `ChangeDetectorRef.markForCheck()` in that handler — never drop OnPush.
- Security (Angular 15 exception, TKT-1 D1; design D13): employee data rendered by interpolation only; never `[innerHTML]` or `bypassSecurityTrust*`; no `console.*` call with employee data, and the load error is not logged; nothing written to `localStorage`/`sessionStorage`/IndexedDB; no `HttpClient`; search and filter state never goes into the URL (no router query params).
- Exact copy: heading `Employees`; search label `Search by name or email`; `Department` with `All departments`; `Status` with `All statuses`, `Active`, `On leave`, `Inactive`; `Sort by` with `Name A–Z`, `Name Z–A`, `Newest hires`, `Oldest hires` (en dash U+2013); column headers `Name`, `Email`, `Department`, `Job title`, `Status`; empty row `No employees found`; load error `Employees couldn't be loaded. Try again later.`; live region `No employees found` / `1 employee found` / `<n> employees found`.
- Values: search debounce `300` ms; page size `5` by default, choices `5`, `10`, `20`; default sort Name A–Z; every sort breaks ties by `id` ascending; name means `firstName + ' ' + lastName`, compared with `localeCompare(…, undefined, { sensitivity: 'base' })`.
- Any change to the search, a filter, the sort or the page size returns to the first page.
- Tests: Karma + Jasmine, no real waits (`fakeAsync`/`tick`/`flush` only), no calls outside the browser, fictional seed or `example.com` data only. DOM selectors in the tests are the Material 15 MDC class names (`.mat-mdc-select-trigger`, `.mat-mdc-paginator-range-label`, `.mat-mdc-paginator-navigation-next`, `tr.mat-mdc-row`, `.mat-column-name`, `.mat-mdc-table-sticky`); if the installed version renders a different class, use the one it renders — never weaken an assertion. The paginator's range label uses an en dash: `1 – 5 of 8`.
- Component style budget is 4 kB per component (`angular.json`); keep `employees-page.component.scss` small.
- All file paths are relative to the repo root (`my-first-project`). Never edit anything under `docs/specs/` or `docs/plans/`.
- Gates before the last commit: `npm run lint`, `npm test`, `npm run build`, `npm run format:check` all pass.

## Review Focus

Inputs and conditions the design implies but its listed tests don't exercise, most likely first:

1. A search of only spaces (`"   "`) — treated as an empty search: all employees shown, not "No employees found". (Task 1)
2. Search text with pattern characters (`.`, `(`, `.*`) — matched literally as text, never as a regular expression, and never throws: `(` finds no one, `maya.patel` finds only Maya Patel. (Task 1)
3. Exactly one result — the live region says `1 employee found`, not `1 employees found`. (Task 1, Task 3)
4. The data service returns an empty list — "No employees found" in the table, pager `0 of 0`, no load-error message. (Task 2)
5. Picking a department, then `All departments` again — every employee who matches the other choices comes back, and the select shows `All departments`. (Task 3)

## Repo map

| Order | Repo | Tasks | What changes |
|---|---|---|---|
| 1 | my-first-project | 1–5 | plain list rules file; Employees page rewritten as the searchable, filterable, sortable, paged table; README updated |

---

## Repo 1: my-first-project

### Task 1 [my-first-project]: Employee list rules (matching, sorting, labels)

**Files:**
- Create: `src/app/employees/employee-list-rules.ts`
- Test: `src/app/employees/employee-list-rules.spec.ts`

**Interfaces:**
- Consumes: `Employee`, `EmployeeStatus` from `src/app/core/employees/employee.model.ts`; `EMPLOYEE_SEED` (tests only).
- Produces (all exported from `src/app/employees/employee-list-rules.ts`, no Angular imports):
  ```ts
  export type EmployeeSortOption = 'name-asc' | 'name-desc' | 'hire-date-desc' | 'hire-date-asc';
  export type EmployeeSortColumn = 'name' | 'hireDate';
  export interface EmployeeSortState { active: EmployeeSortColumn; direction: 'asc' | 'desc'; }
  export interface EmployeeListFilter { search: string; department: string | null; status: EmployeeStatus | null; } // null = All
  export const SEARCH_DEBOUNCE_MS = 300;
  export const DEFAULT_PAGE_SIZE = 5;
  export const PAGE_SIZE_OPTIONS: readonly number[]; // [5, 10, 20]
  export const DEFAULT_SORT_OPTION: EmployeeSortOption; // 'name-asc'
  export const EMPLOYEE_SORT_OPTIONS: readonly { value: EmployeeSortOption; label: string }[]; // Name A–Z, Name Z–A, Newest hires, Oldest hires
  export const EMPLOYEE_STATUSES: readonly EmployeeStatus[]; // ['active', 'on-leave', 'inactive']
  export function fullName(employee: Employee): string;
  export function matchesEmployeeFilter(employee: Employee, filter: EmployeeListFilter): boolean;
  export function sortEmployees(employees: readonly Employee[], option: EmployeeSortOption): Employee[];
  export function sortStateFor(option: EmployeeSortOption): EmployeeSortState;
  export function sortOptionFor(active: string, direction: string): EmployeeSortOption;
  export function listDepartments(employees: readonly Employee[]): string[];
  export function statusLabel(status: EmployeeStatus): string;
  export function resultCountMessage(count: number): string;
  ```

- [ ] **Step 1: Write the failing tests** in `src/app/employees/employee-list-rules.spec.ts`

```ts
import { EMPLOYEE_SEED } from '../core/employees/employee-seed';
import { Employee } from '../core/employees/employee.model';
import {
  DEFAULT_SORT_OPTION,
  EMPLOYEE_SORT_OPTIONS,
  EmployeeListFilter,
  listDepartments,
  matchesEmployeeFilter,
  resultCountMessage,
  sortEmployees,
  sortOptionFor,
  sortStateFor,
  statusLabel,
} from './employee-list-rules';

const ALL: EmployeeListFilter = { search: '', department: null, status: null };
const names = (employees: readonly Employee[]) => employees.map((e) => `${e.firstName} ${e.lastName}`);
const matching = (filter: Partial<EmployeeListFilter>) =>
  names(EMPLOYEE_SEED.filter((e) => matchesEmployeeFilter(e, { ...ALL, ...filter })));
const BY_NAME = ['Aisha Khan', 'Ethan Brown', 'Liam Chen', 'Lucas Martin', 'Maya Patel', 'Noah Williams', 'Olivia Garcia', 'Sofia Rossi'];
const NEWEST = ['Lucas Martin', 'Aisha Khan', 'Sofia Rossi', 'Noah Williams', 'Olivia Garcia', 'Maya Patel', 'Ethan Brown', 'Liam Chen'];

describe('matchesEmployeeFilter', () => {
  it('matches everyone with an empty or whitespace-only search', () => {
    expect(matching({}).length).toBe(8);
    expect(matching({ search: '   ' }).length).toBe(8);
  });
  it('matches part of the name as shown, ignoring case and outer spaces', () => {
    expect(matching({ search: 'maya' })).toEqual(['Maya Patel']);
    expect(matching({ search: 'PATEL' })).toEqual(['Maya Patel']);
    expect(matching({ search: '  maya pat ' })).toEqual(['Maya Patel']);
  });
  it('matches part of the email', () => {
    expect(matching({ search: 'CHEN@EXAMPLE' })).toEqual(['Liam Chen']);
  });
  it('treats pattern characters as plain text', () => {
    expect(matching({ search: 'maya.patel' })).toEqual(['Maya Patel']);
    expect(matching({ search: '.' }).length).toBe(8);
    expect(matching({ search: '(' })).toEqual([]);
    expect(matching({ search: '.*' })).toEqual([]);
  });
  it('filters by department and by status, alone and together', () => {
    expect(matching({ department: 'Engineering' })).toEqual(['Maya Patel', 'Liam Chen', 'Sofia Rossi']);
    expect(matching({ status: 'on-leave' })).toEqual(['Sofia Rossi', 'Lucas Martin']);
    expect(matching({ department: 'Engineering', status: 'on-leave' })).toEqual(['Sofia Rossi']);
    expect(matching({ department: 'Sales', status: 'inactive' })).toEqual([]);
  });
  it('combines the search with the filters', () => {
    expect(matching({ search: 'liam' })).toEqual(['Liam Chen', 'Noah Williams']);
    expect(matching({ search: 'liam', department: 'Sales' })).toEqual(['Noah Williams']);
  });
});

describe('sortEmployees', () => {
  it('sorts by the name as shown, A–Z and Z–A', () => {
    expect(names(sortEmployees(EMPLOYEE_SEED, 'name-asc'))).toEqual(BY_NAME);
    expect(names(sortEmployees(EMPLOYEE_SEED, 'name-desc'))).toEqual([...BY_NAME].reverse());
  });
  it('sorts by hire date, newest and oldest first', () => {
    expect(names(sortEmployees(EMPLOYEE_SEED, 'hire-date-desc'))).toEqual(NEWEST);
    expect(names(sortEmployees(EMPLOYEE_SEED, 'hire-date-asc'))).toEqual([...NEWEST].reverse());
  });
  it('ignores case in names and breaks ties by id in every order', () => {
    const twins: Employee[] = [
      { ...EMPLOYEE_SEED[0], id: 12, firstName: 'maya' },
      { ...EMPLOYEE_SEED[0], id: 10 },
      { ...EMPLOYEE_SEED[0], id: 11 },
    ];
    for (const { value } of EMPLOYEE_SORT_OPTIONS) {
      expect(sortEmployees(twins, value).map((e) => e.id)).toEqual([10, 11, 12]);
    }
  });
  it('returns a new array and leaves the input unchanged', () => {
    const input = [...EMPLOYEE_SEED];
    expect(sortEmployees(input, 'name-desc')).not.toBe(input);
    expect(input).toEqual([...EMPLOYEE_SEED]);
  });
});

describe('sort options', () => {
  it('offers the four Sort by choices, Name A–Z first and default', () => {
    expect(EMPLOYEE_SORT_OPTIONS.map((o) => o.label)).toEqual(['Name A–Z', 'Name Z–A', 'Newest hires', 'Oldest hires']);
    expect(EMPLOYEE_SORT_OPTIONS[0].value).toBe(DEFAULT_SORT_OPTION);
    expect(DEFAULT_SORT_OPTION).toBe('name-asc');
  });
  it('maps every option to a table sort state and back', () => {
    expect(sortStateFor('name-asc')).toEqual({ active: 'name', direction: 'asc' });
    expect(sortStateFor('hire-date-desc')).toEqual({ active: 'hireDate', direction: 'desc' });
    for (const { value } of EMPLOYEE_SORT_OPTIONS) {
      const state = sortStateFor(value);
      expect(sortOptionFor(state.active, state.direction)).toBe(value);
    }
  });
  it('falls back to Name A–Z for a cleared or unknown sort', () => {
    expect(sortOptionFor('name', '')).toBe('name-asc');
    expect(sortOptionFor('hireDate', '')).toBe('name-asc');
    expect(sortOptionFor('email', 'desc')).toBe('name-asc');
  });
});

describe('labels', () => {
  it('lists the distinct departments A–Z', () => {
    expect(listDepartments(EMPLOYEE_SEED)).toEqual(['Engineering', 'Finance', 'People', 'Sales']);
    expect(listDepartments([])).toEqual([]);
  });
  it('labels every status', () => {
    expect(statusLabel('active')).toBe('Active');
    expect(statusLabel('on-leave')).toBe('On leave');
    expect(statusLabel('inactive')).toBe('Inactive');
  });
  it('words the result count for screen readers', () => {
    expect(resultCountMessage(0)).toBe('No employees found');
    expect(resultCountMessage(1)).toBe('1 employee found');
    expect(resultCountMessage(8)).toBe('8 employees found');
  });
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- --include=src/app/employees/employee-list-rules.spec.ts`
Expected: FAIL — `Cannot find module './employee-list-rules'`.

- [ ] **Step 3: Implement `src/app/employees/employee-list-rules.ts`** with exactly the exports in the Interfaces block.
  - `matchesEmployeeFilter`: trim and lower-case the search once; match with `String.prototype.includes` against the lower-cased `fullName(employee)` and email (never `RegExp`); a `null` department/status matches all; all three must hold.
  - `sortEmployees`: copy the input (`[...employees].sort(…)`); compare by the option's key — `fullName` with `localeCompare(…, undefined, { sensitivity: 'base' })`, or `hireDate` as ISO strings — reversed for `name-desc`/`hire-date-desc`, then by `id` ascending in every option.
  - `sortOptionFor`: `hireDate`+`asc` → `hire-date-asc`; `hireDate`+`desc` → `hire-date-desc`; `name`+`desc` → `name-desc`; anything else → `DEFAULT_SORT_OPTION`. `sortStateFor` is its inverse.
  - `listDepartments`: distinct values, sorted with `localeCompare`. `statusLabel`: a `Record<EmployeeStatus, string>`. `resultCountMessage`: `0` → `No employees found`, `1` → `1 employee found`, else `<n> employees found`.

- [ ] **Step 4: Run to verify it passes**

Run: `npm test -- --include=src/app/employees/employee-list-rules.spec.ts`
Expected: PASS — all specs in the file succeed.

- [ ] **Step 5: Commit**

```bash
git add src/app/employees/employee-list-rules.ts src/app/employees/employee-list-rules.spec.ts
git commit -m "feat(employees): add employee list matching, sorting and label rules"
```

---

### Task 2 [my-first-project]: Employees table with paging, empty state, live region and load error

**Files:**
- Modify: `src/app/employees/employees-page.component.ts`, `src/app/employees/employees-page.component.html`
- Create: `src/app/employees/employees-page.component.scss`
- Test: `src/app/employees/employees-page.component.spec.ts` (replace the placeholder test)

**Interfaces:**
- Consumes: from Task 1 — `sortEmployees`, `sortOptionFor`, `listDepartments`, `statusLabel`, `resultCountMessage`, `DEFAULT_PAGE_SIZE`, `PAGE_SIZE_OPTIONS`; `EmployeeService.getAll(): Observable<Employee[]>` (unchanged).
- Produces (on `EmployeesPageComponent`, selector `app-employees-page`):
  - `type EmployeeListView = { status: 'loaded'; departments: string[] } | { status: 'error' }` (file-local)
  - `readonly dataSource: MatTableDataSource<Employee>` — `sortData = (data, sort) => sortEmployees(data, sortOptionFor(sort.active, sort.direction))`
  - `readonly view$: Observable<EmployeeListView>` — `getAll()` → `tap` sets `dataSource.data` → `map` to `loaded` with `listDepartments(...)`; `catchError(() => of({ status: 'error' }))`, nothing logged
  - `readonly resultMessage$: Observable<string>` — `dataSource.connect()` mapped to `resultCountMessage(dataSource.filteredData.length)`
  - `readonly displayedColumns = ['name', 'email', 'department', 'jobTitle', 'status']`, `readonly defaultPageSize`, `readonly pageSizeOptions = [...PAGE_SIZE_OPTIONS]`, `readonly statusLabel`
  - `@ViewChild(MatSort) set sort(sort: MatSort | undefined)` and `@ViewChild(MatPaginator) set paginator(paginator: MatPaginator | undefined)` — store the instance (`private sortRef?`, `private paginatorRef?`) and assign it to the data source (`?? null`); setters, because the table renders inside `*ngIf`
  - `onPageChange(event: PageEvent): void` — when `event.pageSize` differs from the last size seen, remember it and call `paginatorRef?.firstPage()`
  - Spec helpers (in the spec file, reused by Tasks 3–4): `text(node)`, `createPage(employees$?)`, `settle(fixture)`, `names(el)`, `rangeLabel(el)`, `liveRegion(el)` (reads `p.result-count`), `nextPage(fixture)`, `openOptions(fixture, trigger)` (opens a select, returns its `mat-option`s — click one to close it), `chooseOption(fixture, trigger, text)` (opens and picks; only call it with the panel closed)

- [ ] **Step 1: Write the failing tests** — replace `src/app/employees/employees-page.component.spec.ts` with:

```ts
import { ComponentFixture, fakeAsync, flush, TestBed } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Observable, of, throwError } from 'rxjs';
import { EMPLOYEE_SEED } from '../core/employees/employee-seed';
import { Employee } from '../core/employees/employee.model';
import { EmployeeService } from '../core/employees/employee.service';
import { EmployeesPageComponent } from './employees-page.component';

type PageFixture = ComponentFixture<EmployeesPageComponent>;
const seed = (): Employee[] => EMPLOYEE_SEED.map((e) => ({ ...e }));
const text = (node: Element | null | undefined) => node?.textContent?.trim() ?? '';

function settle(fixture: PageFixture): void {
  fixture.detectChanges();
  flush();
  fixture.detectChanges();
}
function createPage(employees$: Observable<Employee[]> = of(seed())) {
  const service: EmployeeService = { getAll: () => employees$ };
  TestBed.configureTestingModule({
    imports: [EmployeesPageComponent],
    providers: [provideNoopAnimations(), { provide: EmployeeService, useValue: service }],
  });
  const fixture = TestBed.createComponent(EmployeesPageComponent);
  settle(fixture);
  return { fixture, el: fixture.nativeElement as HTMLElement };
}
const names = (el: HTMLElement) => Array.from(el.querySelectorAll('tr.mat-mdc-row td.mat-column-name')).map(text);
const rangeLabel = (el: HTMLElement) => text(el.querySelector('.mat-mdc-paginator-range-label'));
const liveRegion = (el: HTMLElement) => text(el.querySelector('p.result-count'));
function nextPage(fixture: PageFixture): void {
  (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.mat-mdc-paginator-navigation-next')?.click();
  settle(fixture);
}
function openOptions(fixture: PageFixture, trigger: HTMLElement): HTMLElement[] {
  trigger.click();
  settle(fixture);
  return Array.from(document.querySelectorAll<HTMLElement>('mat-option'));
}
function chooseOption(fixture: PageFixture, trigger: HTMLElement, optionText: string): void {
  const option = openOptions(fixture, trigger).find((o) => text(o) === optionText);
  if (!option) throw new Error(`No option "${optionText}"`);
  option.click();
  settle(fixture);
}
const pageSizeTrigger = (el: HTMLElement) => {
  const trigger = el.querySelector<HTMLElement>('mat-paginator .mat-mdc-select-trigger');
  if (!trigger) throw new Error('No page size select');
  return trigger;
};

describe('EmployeesPageComponent', () => {
  it('shows the heading, the five columns and the first 5 employees by name (AC1)', fakeAsync(() => {
    const { el } = createPage();
    expect(text(el.querySelector('h1'))).toBe('Employees');
    expect(Array.from(el.querySelectorAll('th.mat-mdc-header-cell')).map(text)).toEqual(['Name', 'Email', 'Department', 'Job title', 'Status']);
    expect(names(el)).toEqual(['Aisha Khan', 'Ethan Brown', 'Liam Chen', 'Lucas Martin', 'Maya Patel']);
    expect(Array.from(el.querySelectorAll('tr.mat-mdc-row')[0].querySelectorAll('td')).map(text)).toEqual(['Aisha Khan', 'aisha.khan@example.com', 'Sales', 'Sales Operations Analyst', 'Active']);
    expect(rangeLabel(el)).toBe('1 – 5 of 8');
  }));
  it('pages forward and offers 5, 10 and 20 rows per page; a new page size goes to page 1', fakeAsync(() => {
    const { fixture, el } = createPage();
    nextPage(fixture);
    expect(names(el)).toEqual(['Noah Williams', 'Olivia Garcia', 'Sofia Rossi']);
    expect(rangeLabel(el)).toBe('6 – 8 of 8');
    const sizes = openOptions(fixture, pageSizeTrigger(el));
    expect(sizes.map(text)).toEqual(['5', '10', '20']);
    sizes[1].click();
    settle(fixture);
    expect(rangeLabel(el)).toBe('1 – 8 of 8');
    expect(names(el).length).toBe(8);
  }));
  it('announces the result count in a polite live region', fakeAsync(() => {
    const { el } = createPage();
    expect(liveRegion(el)).toBe('8 employees found');
    expect(el.querySelector('p.result-count')?.getAttribute('aria-live')).toBe('polite');
  }));
  it('shows "No employees found" and 0 of 0 when there are no employees', fakeAsync(() => {
    const { el } = createPage(of([]));
    expect(text(el.querySelector('table'))).toContain('No employees found');
    expect(rangeLabel(el)).toBe('0 of 0');
    expect(liveRegion(el)).toBe('No employees found');
    expect(el.querySelector('[role="alert"]')).toBeNull();
  }));
  it('shows the load-error message instead of the table when loading fails', fakeAsync(() => {
    const { el } = createPage(throwError(() => new Error('test-failure')));
    expect(text(el.querySelector('[role="alert"]'))).toBe("Employees couldn't be loaded. Try again later.");
    expect(el.querySelector('table')).toBeNull();
    expect(el.querySelector('mat-paginator')).toBeNull();
    expect(text(el.querySelector('h1'))).toBe('Employees');
  }));
  it('pins the Name column inside a sideways-scrolling container', fakeAsync(() => {
    const { el } = createPage();
    expect(el.querySelector('.table-container table')).not.toBeNull();
    expect(el.querySelector('th.mat-column-name')?.classList).toContain('mat-mdc-table-sticky');
  }));
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- --include=src/app/employees/employees-page.component.spec.ts`
Expected: FAIL — no `th.mat-mdc-header-cell` / range label on the placeholder page (e.g. `Expected [] to equal ['Name', …]`).

- [ ] **Step 3: Implement the component class** in `employees-page.component.ts` with the members in the Interfaces block. `imports: [NgIf, AsyncPipe, MatTableModule, MatSortModule, MatPaginatorModule]`, `styleUrls: ['./employees-page.component.scss']`, OnPush, `EmployeeService` via `inject()`.

- [ ] **Step 4: Write the template** `employees-page.component.html` (Tasks 3–4 add the controls above the live region):

```html
<h1>Employees</h1>
<ng-container *ngIf="view$ | async as view">
  <p *ngIf="view.status === 'error'" role="alert">Employees couldn't be loaded. Try again later.</p>
  <ng-container *ngIf="view.status === 'loaded'">
    <p class="result-count cdk-visually-hidden" aria-live="polite">{{ resultMessage$ | async }}</p>
    <div class="table-container">
      <table mat-table [dataSource]="dataSource" matSort matSortActive="name" matSortDirection="asc" matSortDisableClear>
        <ng-container matColumnDef="name" sticky>
          <th mat-header-cell *matHeaderCellDef scope="col">Name</th>
          <td mat-cell *matCellDef="let employee">{{ employee.firstName }} {{ employee.lastName }}</td>
        </ng-container>
        <!-- email "Email", department "Department", jobTitle "Job title": same shape, interpolating the field -->
        <!-- status "Status": {{ statusLabel(employee.status) }} -->
        <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
        <tr mat-row *matRowDef="let row; columns: displayedColumns"></tr>
        <tr *matNoDataRow><td [attr.colspan]="displayedColumns.length">No employees found</td></tr>
      </table>
    </div>
    <mat-paginator [pageSize]="defaultPageSize" [pageSizeOptions]="pageSizeOptions" aria-label="Choose a page of employees" (page)="onPageChange($event)"></mat-paginator>
  </ng-container>
</ng-container>
```

- [ ] **Step 5: Add the styles** in `employees-page.component.scss`: `.table-container { overflow-x: auto; }`; `table { width: 100%; min-width: 720px; }` (so narrow screens scroll sideways); the pinned Name cells get the table's white background (`.mat-column-name { background: #fff; }`) so scrolled columns don't show through.

- [ ] **Step 6: Run to verify it passes**

Run: `npm test -- --include=src/app/employees/employees-page.component.spec.ts`
Expected: PASS — 6 specs. Then `npm test` — Expected: every spec passes, including `app.routes.spec.ts` (Employees heading still rendered with `appConfig` providers).

- [ ] **Step 7: Commit**

```bash
git add src/app/employees/employees-page.component.ts src/app/employees/employees-page.component.html src/app/employees/employees-page.component.scss src/app/employees/employees-page.component.spec.ts
git commit -m "feat(employees): show the employee table with paging, empty state and load error"
```

---

### Task 3 [my-first-project]: Search and Department/Status filters

**Files:**
- Modify: `src/app/employees/employees-page.component.ts`, `src/app/employees/employees-page.component.html`, `src/app/employees/employees-page.component.scss`
- Test: `src/app/employees/employees-page.component.spec.ts`

**Interfaces:**
- Consumes: Task 1 — `matchesEmployeeFilter`, `EmployeeListFilter`, `EMPLOYEE_STATUSES`, `SEARCH_DEBOUNCE_MS`, `statusLabel`; Task 2 — `dataSource`, `paginatorRef`, `view.departments`, spec helpers.
- Produces (on `EmployeesPageComponent`, now `implements OnDestroy`):
  - `readonly searchControl = new FormControl('', { nonNullable: true })`
  - `readonly departmentControl = new FormControl('', { nonNullable: true })` — `''` is "All departments"
  - `readonly statusControl = new FormControl<EmployeeStatus | ''>('', { nonNullable: true })` — `''` is "All statuses"
  - `readonly statusOptions = EMPLOYEE_STATUSES`
  - `private activeFilter: EmployeeListFilter` (starts all-empty); `dataSource.filterPredicate = (employee) => matchesEmployeeFilter(employee, this.activeFilter)`
  - `private readonly filterSubscription: Subscription` from `combineLatest` of search (`debounceTime(SEARCH_DEBOUNCE_MS)`, `distinctUntilChanged`, `startWith('')`), department and status (`startWith('')`), mapped to `EmployeeListFilter` (`''` → `null`); each emission calls `applyFilter`; unsubscribed in `ngOnDestroy()`
  - `private applyFilter(filter: EmployeeListFilter): void` — sets `activeFilter`, sets `dataSource.filter = JSON.stringify(filter)` (a non-empty key: `MatTableDataSource` skips the predicate when `filter` is `''` and re-filters whenever it is set), then `paginatorRef?.firstPage()`
  - Spec helpers: `selectTrigger(el, label)`, `selectedText(el, label)`, `typeSearch(fixture, value)`

- [ ] **Step 1: Write the failing tests** — add to `employees-page.component.spec.ts` (import `tick` and `SEARCH_DEBOUNCE_MS`):

```ts
function selectTrigger(el: HTMLElement, label: string): HTMLElement {
  const field = Array.from(el.querySelectorAll('mat-form-field')).find((f) => text(f.querySelector('mat-label')) === label);
  const trigger = field?.querySelector<HTMLElement>('.mat-mdc-select-trigger');
  if (!trigger) throw new Error(`No select labelled "${label}"`);
  return trigger;
}
const selectedText = (el: HTMLElement, label: string) => text(selectTrigger(el, label));
function typeSearch(fixture: PageFixture, value: string): void {
  const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[type="search"]');
  if (!input) throw new Error('No search box');
  input.value = value;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

describe('EmployeesPageComponent search and filters', () => {
  it('has a labelled search box and the Department and Status choices', fakeAsync(() => {
    const { fixture, el } = createPage();
    expect(text(el.querySelector('input[type="search"]')?.closest('mat-form-field')?.querySelector('mat-label'))).toBe('Search by name or email');
    expect(selectedText(el, 'Department')).toBe('All departments');
    expect(selectedText(el, 'Status')).toBe('All statuses');
    const departments = openOptions(fixture, selectTrigger(el, 'Department'));
    expect(departments.map(text)).toEqual(['All departments', 'Engineering', 'Finance', 'People', 'Sales']);
    departments[0].click();
    settle(fixture);
    expect(openOptions(fixture, selectTrigger(el, 'Status')).map(text)).toEqual(['All statuses', 'Active', 'On leave', 'Inactive']);
  }));
  it('filters by part of a name 300 ms after typing stops (AC2)', fakeAsync(() => {
    const { fixture, el } = createPage();
    typeSearch(fixture, 'pat');
    tick(SEARCH_DEBOUNCE_MS - 1);
    fixture.detectChanges();
    expect(names(el).length).toBe(5);
    tick(1);
    fixture.detectChanges();
    expect(names(el)).toEqual(['Maya Patel']);
    expect(rangeLabel(el)).toBe('1 – 1 of 1');
    expect(liveRegion(el)).toBe('1 employee found');
  }));
  it('filters by part of an email (AC2)', fakeAsync(() => {
    const { fixture, el } = createPage();
    typeSearch(fixture, 'CHEN@EXAMPLE');
    settle(fixture);
    expect(names(el)).toEqual(['Liam Chen']);
  }));
  it('filters by department, then status, then back to All departments (AC3)', fakeAsync(() => {
    const { fixture, el } = createPage();
    chooseOption(fixture, selectTrigger(el, 'Department'), 'Engineering');
    expect(names(el)).toEqual(['Liam Chen', 'Maya Patel', 'Sofia Rossi']);
    expect(rangeLabel(el)).toBe('1 – 3 of 3');
    chooseOption(fixture, selectTrigger(el, 'Status'), 'On leave');
    expect(names(el)).toEqual(['Sofia Rossi']);
    chooseOption(fixture, selectTrigger(el, 'Department'), 'All departments');
    expect(selectedText(el, 'Department')).toBe('All departments');
    expect(names(el)).toEqual(['Lucas Martin', 'Sofia Rossi']);
  }));
  it('combines the search with a filter (AC2 + AC3)', fakeAsync(() => {
    const { fixture, el } = createPage();
    chooseOption(fixture, selectTrigger(el, 'Department'), 'Sales');
    typeSearch(fixture, 'liam');
    settle(fixture);
    expect(names(el)).toEqual(['Noah Williams']);
  }));
  it('shows "No employees found" when nothing matches (AC4)', fakeAsync(() => {
    const { fixture, el } = createPage();
    typeSearch(fixture, 'zzz');
    settle(fixture);
    expect(names(el)).toEqual([]);
    expect(text(el.querySelector('table'))).toContain('No employees found');
    expect(rangeLabel(el)).toBe('0 of 0');
    expect(liveRegion(el)).toBe('No employees found');
  }));
  it('goes back to page 1 when the search changes', fakeAsync(() => {
    const { fixture, el } = createPage();
    nextPage(fixture);
    expect(rangeLabel(el)).toBe('6 – 8 of 8');
    typeSearch(fixture, 'example');
    settle(fixture);
    expect(rangeLabel(el)).toBe('1 – 5 of 8');
  }));
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- --include=src/app/employees/employees-page.component.spec.ts`
Expected: FAIL — `No select labelled "Department"` / `No search box`.

- [ ] **Step 3: Implement the filter members** from the Interfaces block in `employees-page.component.ts`; add `NgFor`, `ReactiveFormsModule`, `MatFormFieldModule`, `MatInputModule`, `MatSelectModule` to `imports`.

- [ ] **Step 4: Add the controls** to the template, inside the `loaded` container, above the live region: a `<div class="controls">` with three `mat-form-field`s — `<mat-label>Search by name or email</mat-label>` + `<input matInput type="search" autocomplete="off" [formControl]="searchControl" />`; `<mat-label>Department</mat-label>` + `mat-select [formControl]="departmentControl"` with `<mat-option value="">All departments</mat-option>` then one option per `view.departments`; `<mat-label>Status</mat-label>` + `mat-select [formControl]="statusControl"` with `<mat-option value="">All statuses</mat-option>` then one per `statusOptions`, showing `statusLabel(status)`. `''` (not `null`) is the "All" value so the select shows its text.

- [ ] **Step 5: Style the controls** so they wrap and stack on phones: `.controls { display: flex; flex-wrap: wrap; column-gap: 16px; }` and `.controls mat-form-field { flex: 1 1 200px; }`.

- [ ] **Step 6: Run to verify it passes**

Run: `npm test -- --include=src/app/employees/employees-page.component.spec.ts`
Expected: PASS — 13 specs (Task 2's 6 + these 7).

- [ ] **Step 7: Commit**

```bash
git add src/app/employees/employees-page.component.ts src/app/employees/employees-page.component.html src/app/employees/employees-page.component.scss src/app/employees/employees-page.component.spec.ts
git commit -m "feat(employees): search by name or email and filter by department and status"
```

---

### Task 4 [my-first-project]: Name header sorting and the "Sort by" menu, kept in step

**Files:**
- Modify: `src/app/employees/employees-page.component.ts`, `src/app/employees/employees-page.component.html`
- Test: `src/app/employees/employees-page.component.spec.ts`

**Interfaces:**
- Consumes: Task 1 — `EMPLOYEE_SORT_OPTIONS`, `DEFAULT_SORT_OPTION`, `EmployeeSortOption`, `sortStateFor`, `sortOptionFor`; Task 2 — `sortRef`, `paginatorRef`, `dataSource.sortData`; Task 3 — `selectTrigger`, `selectedText`.
- Produces (on `EmployeesPageComponent`):
  - `readonly sortOptions = EMPLOYEE_SORT_OPTIONS`
  - `readonly sortControl = new FormControl<EmployeeSortOption>(DEFAULT_SORT_OPTION, { nonNullable: true })`
  - `onSortOptionChange(option: EmployeeSortOption): void` — bound to the menu's `(selectionChange)` (fires on user choice only, so no loop); sets `sortRef.active`/`sortRef.direction` from `sortStateFor(option)` and emits `sortRef.sortChange` with that state
  - `onSortChange(sort: Sort): void` — bound to the table's `(matSortChange)` (header clicks and the emit above); `sortControl.setValue(sortOptionFor(sort.active, sort.direction))`, then `paginatorRef?.firstPage()`
  - Spec helper: `nameHeader(el)`

- [ ] **Step 1: Write the failing tests** — add to `employees-page.component.spec.ts`:

```ts
const nameHeader = (el: HTMLElement) => {
  const header = el.querySelector<HTMLElement>('th.mat-column-name');
  if (!header) throw new Error('No Name header');
  return header;
};
const Z_TO_A = ['Sofia Rossi', 'Olivia Garcia', 'Noah Williams', 'Maya Patel', 'Lucas Martin'];
const A_TO_Z = ['Aisha Khan', 'Ethan Brown', 'Liam Chen', 'Lucas Martin', 'Maya Patel'];

describe('EmployeesPageComponent sorting', () => {
  it('starts on Name A–Z and offers the four Sort by choices', fakeAsync(() => {
    const { fixture, el } = createPage();
    expect(selectedText(el, 'Sort by')).toBe('Name A–Z');
    expect(nameHeader(el).getAttribute('aria-sort')).toBe('ascending');
    expect(openOptions(fixture, selectTrigger(el, 'Sort by')).map(text)).toEqual(['Name A–Z', 'Name Z–A', 'Newest hires', 'Oldest hires']);
  }));
  it('toggles Z–A and A–Z on Name header clicks, and the menu follows (AC5)', fakeAsync(() => {
    const { fixture, el } = createPage();
    nameHeader(el).click();
    settle(fixture);
    expect(names(el)).toEqual(Z_TO_A);
    expect(nameHeader(el).getAttribute('aria-sort')).toBe('descending');
    expect(selectedText(el, 'Sort by')).toBe('Name Z–A');
    nameHeader(el).click();
    settle(fixture);
    expect(names(el)).toEqual(A_TO_Z);
    expect(nameHeader(el).getAttribute('aria-sort')).toBe('ascending');
    expect(selectedText(el, 'Sort by')).toBe('Name A–Z');
  }));
  it('sorts by hire date from the menu, and a Name click returns to A–Z', fakeAsync(() => {
    const { fixture, el } = createPage();
    chooseOption(fixture, selectTrigger(el, 'Sort by'), 'Name Z–A');
    expect(names(el)).toEqual(Z_TO_A);
    expect(nameHeader(el).getAttribute('aria-sort')).toBe('descending');
    chooseOption(fixture, selectTrigger(el, 'Sort by'), 'Newest hires');
    expect(names(el)).toEqual(['Lucas Martin', 'Aisha Khan', 'Sofia Rossi', 'Noah Williams', 'Olivia Garcia']);
    expect(nameHeader(el).getAttribute('aria-sort')).toBe('none');
    chooseOption(fixture, selectTrigger(el, 'Sort by'), 'Oldest hires');
    expect(names(el)).toEqual(['Liam Chen', 'Ethan Brown', 'Maya Patel', 'Olivia Garcia', 'Noah Williams']);
    nameHeader(el).click();
    settle(fixture);
    expect(names(el)).toEqual(A_TO_Z);
    expect(selectedText(el, 'Sort by')).toBe('Name A–Z');
  }));
  it('goes back to page 1 when the sort changes, from the header or the menu', fakeAsync(() => {
    const { fixture, el } = createPage();
    nextPage(fixture);
    nameHeader(el).click();
    settle(fixture);
    expect(rangeLabel(el)).toBe('1 – 5 of 8');
    nextPage(fixture);
    chooseOption(fixture, selectTrigger(el, 'Sort by'), 'Oldest hires');
    expect(rangeLabel(el)).toBe('1 – 5 of 8');
  }));
});
```

- [ ] **Step 2: Run to verify it fails**

Run: `npm test -- --include=src/app/employees/employees-page.component.spec.ts`
Expected: FAIL — `No select labelled "Sort by"`, and the Name header has no `aria-sort`.

- [ ] **Step 3: Implement the sort members** from the Interfaces block in `employees-page.component.ts`.

- [ ] **Step 4: Update the template.** Add a fourth field to `.controls`: `<mat-label>Sort by</mat-label>` + `mat-select [formControl]="sortControl" (selectionChange)="onSortOptionChange($event.value)"` with one `mat-option` per `sortOptions` (`[value]="option.value"`, text `option.label`). Make the Name header sortable: `<th mat-header-cell *matHeaderCellDef mat-sort-header scope="col">Name</th>` (the table's `matSortDisableClear` keeps it A–Z ↔ Z–A, never unsorted), and add `(matSortChange)="onSortChange($event)"` to the `table`.

- [ ] **Step 5: Run to verify it passes**

Run: `npm test -- --include=src/app/employees/employees-page.component.spec.ts`
Expected: PASS — 17 specs.

- [ ] **Step 6: Commit**

```bash
git add src/app/employees/employees-page.component.ts src/app/employees/employees-page.component.html src/app/employees/employees-page.component.spec.ts
git commit -m "feat(employees): sort by name or hire date from the Name header and a Sort by menu"
```

---

### Task 5 [my-first-project]: README and final verification

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: the finished page from Tasks 1–4; npm scripts `lint`, `test`, `build`, `format:check`.
- Produces: nothing new for code.

- [ ] **Step 1: Update `README.md`.**
  - Intro paragraph: replace "a placeholder Employees page" with "an Employees page listing every employee in a searchable, filterable, sortable, paged table".
  - Layout of `src/app/`: `employees/` becomes "the Employees page (lazy-loaded) and `employee-list-rules.ts`, its plain matching, sorting and label rules".
  - Add a short `## Employees page` section: search by part of a name or email (after a 300 ms pause), Department and Status filters, Sort by Name A–Z / Name Z–A / Newest hires / Oldest hires (the Name header also toggles A–Z / Z–A), 5 rows per page (5, 10, 20), "No employees found", and that search and filters are not kept in the address bar.
  - Under "Swapping the data source", add: the Employees page loads the whole list through `getAll()` and filters, sorts and pages it in the browser, so a backend that can't return every employee at once also needs this page reworked to page at the server (design TKT-2, D1).

- [ ] **Step 2: Run the full gates**

Run: `npm run lint` — Expected: `All files pass linting.`
Run: `npm test` — Expected: `Executed N of N SUCCESS` (every spec, including the routes, shell and service specs).
Run: `npm run build` — Expected: build completes with no budget error (the Employees chunk is lazy; `employees-page.component.scss` under 4 kB).
Run: `npm run format:check` — Expected: `All matched files use Prettier code style!` (run `npx prettier --write src README.md` first if it reports files).

- [ ] **Step 3: Security self-check**

Run: `git grep -nE "innerHTML|bypassSecurityTrust|console\.|localStorage|sessionStorage|HttpClient|queryParams" -- src/app/employees`
Expected: no output.

- [ ] **Step 4: Manual check at 360 px (for the PR's "How to test")**

Run `npm start`, open http://localhost:4200/employees, set the browser's device toolbar to 360 px wide. Expected: the four controls stack one under another; the table scrolls sideways inside its own area with the Name column pinned and opaque; the pager stays usable. Record the result in the PR's "How to test".

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs(readme): describe the employee list page and its in-browser filtering"
```

---

## Self-review notes

- **Spec coverage:** D1 data source over `getAll()` (Task 2); D2 rules file (Task 1); D3 columns and status labels (Tasks 1–2); D4 search (Tasks 1, 3); D5 filters (Tasks 1, 3); D6 sort menu + Name header in step, ties by id (Tasks 1, 4); D7 paging, 5/10/20, page-1 reset (Tasks 2–4); D8 empty row, 0 of 0, live region (Tasks 1–3); D9 load error, not logged (Task 2); D10 stacked controls, sideways scroll, sticky Name (Tasks 2–3, Task 5 manual); D11 no URL/storage state (Global Constraints, Task 5 step 3); D12 no new packages (Global Constraints); D13 interpolation only (Global Constraints, Task 5 step 3); D14 no Clear filters (nothing built). AC1 Task 2; AC2 and AC3 Task 3; AC4 Tasks 2–3; AC5 Task 4. README update Task 5.
- **New dependencies:** none. **Generated files:** none new (`dist/`, `.angular/`, `coverage/` already in `.gitignore`).
