# TKT-2 — Employee list: view, search and filter — design

## Summary for product

**What the customer can do**
- Open the Employees page and see every employee in a table.
- Search for a person by typing part of their name or email address.
- Narrow the list to one department, one status, or both, and combine that with a search.
- Sort the list by name (A to Z or Z to A) or by hire date (newest or oldest hires first).
- Page through the list five people at a time, or choose to see 10 or 20 per page.

**What they'll see**
- The Employees page now shows a table with each person's name, email, department, job title and status, in place of the "coming in a later story" message.
- Above the table: a search box ("Search by name or email"), a Department choice ("All departments" or one department), a Status choice ("All statuses", Active, On leave or Inactive), and a "Sort by" choice (Name A–Z, Name Z–A, Newest hires, Oldest hires).
- Clicking the Name column heading switches between A to Z and Z to A, and the "Sort by" choice follows along.
- Below the table: page controls showing which rows are on screen (for example "1 – 5 of 8"), with next and previous buttons and the number of rows per page.
- "No employees found" in the table when nothing matches the search and choices.
- "Employees couldn't be loaded. Try again later." if the list can't be loaded.
- On a phone, the search and choices stack one under another, and the table scrolls sideways with the name always visible on the left.

**Rules and limits**
- The search ignores upper and lower case and extra spaces at the start or end, and finds any part of the name as shown ("maya", "patel", "maya pat") or of the email address. The list updates shortly after typing stops.
- The search, the department and the status all have to match for a person to be shown.
- The list starts sorted by name, A to Z.
- Any change to the search, a choice, the sort order or the rows per page goes back to the first page.
- The list still shows only the 8 made-up sample employees from the app shell; nothing is saved.
- Search and choices aren't remembered: leaving the page and coming back starts again with the full list. Names and emails typed into the search never end up in the browser's address bar or history.
- Screen reader users hear how many employees are shown each time the list changes.

**Not included**
- Adding, editing or deleting employees.
- Exporting the list.
- A "clear all" button for the search and choices.
- A hire date column (hire date is only used for sorting).

**Decisions that affect the product**
- Sorting by hire date is offered through the "Sort by" choice instead of a sixth column, so the table keeps the five columns the ticket lists.
- Five rows per page, so paging is visible with the 8 sample employees.
- On phones the table scrolls sideways rather than turning into cards.
- Names are shown and sorted first name first ("Maya Patel").
- The whole list is loaded at once and searched on screen; when a real server replaces the sample data, this page will need rework (or the server will have to send everyone at once).

## Context

`my-first-project` is the Angular 15 + Angular Material 15 app from TKT-1 (merged at `250ddea`). The Employees page (`src/app/employees/employees-page.component.*`) is a placeholder. Data comes from the abstract `EmployeeService` (`getAll(): Observable<Employee[]>`, emits once and completes), provided by `InMemoryEmployeeService` over 8 fictional seed employees (`core/employees/employee-seed.ts`). `Employee` has `id`, `firstName`, `lastName`, `email`, `department`, `jobTitle`, `hireDate` (ISO `YYYY-MM-DD`), `status` (`'active' | 'on-leave' | 'inactive'`).

The repo's own rules (its README and the TKT-1 design in `docs/specs/`) still apply: standalone components, `OnPush`, Observables with the `async` pipe, Angular 15 CLI file naming (`*.component.ts`), Karma + Jasmine, angular-eslint accessibility rules, and the Angular 15 security exception's mitigations — no `HttpClient`, SSR or i18n; never `[innerHTML]`/`bypassSecurityTrust*`; user data rendered only by interpolation. The ticket handles personal data (names, emails) and asks for a security review before merge.

The org architecture convention forbids "loading an entire table/collection into memory to filter in code". The developer chose, knowingly, to let Angular Material's table data source filter, sort and page in the browser over `getAll()` — an approved override for this ticket (D1).

## Repos

| Order | Repo | What changes |
|---|---|---|
| 1 | my-first-project | Employees page rewritten as the searchable, filterable, sortable, paged employee table; a plain rules file for matching/sorting next to it; README's description of the Employees page updated. Carries this design and the plan. |

## Decisions

| # | Decision | Why | Alternatives considered |
|---|---|---|---|
| D1 | The page calls `EmployeeService.getAll()` once and feeds a Material `MatTableDataSource<Employee>`, which searches, filters, sorts and pages in the browser. `EmployeeService` is unchanged. **Approved override** of the architecture convention "Loading an entire table/collection into memory to filter in code — filter in the query" for this ticket. | Developer's choice: least code, uses Material's built-in table features. | Add `getPage(query)`/`getDepartments()` to `EmployeeService` so the data source filters and pages (recommended for the org rule and TKT-1's swap promise; declined). A hand-written filter/sort/page function over `getAll()` (same in-memory drawback). |
| D2 | Matching and sorting rules live in a plain, Angular-free file next to the page, `src/app/employees/employee-list-rules.ts` (+ `.spec.ts`): whether an employee matches a `{ search, department, status }` filter, sorting a list by a sort option (ties broken by `id`), the distinct departments A–Z, and the status label. The page plugs them into the data source (`filterPredicate`, `sortData`). | Org Angular rule ANG-04 (plain logic outside components); unit-testable on its own. | Logic inside the component (harder to test). |
| D3 | Columns, in order: Name (`firstName lastName`), Email, Department, Job title, Status (label: `active` → "Active", `on-leave` → "On leave", `inactive` → "Inactive"). No Hire date column. | The ticket's five columns (developer's choice). | A sixth Hire date column with a sortable header (declined). |
| D4 | Search: one text field labelled "Search by name or email". Trimmed, case-insensitive substring match against the shown full name (`firstName + ' ' + lastName`) or the email. Applied 300 ms after typing stops. Empty search matches everyone. | AC2; "maya pat" should find Maya Patel. | Matching first/last name separately (misses "maya pat"). |
| D5 | Filters: Department select ("All departments" + the distinct departments in the loaded data, A–Z) and Status select ("All statuses", Active, On leave, Inactive). Search, department and status combine with AND. | AC3; departments come from the data, so none is hard-coded. | A fixed department list (goes stale); multi-select filters (not asked for). |
| D6 | Sorting: a "Sort by" select — Name A–Z (default), Name Z–A, Newest hires (hire date descending), Oldest hires (hire date ascending). The Name header is sortable (`mat-sort-header`, `disableClear`), toggling A–Z ↔ Z–A only, never unsorted; the header and the menu stay in step (clicking Name while a hire-date sort is on switches to Name A–Z; choosing a hire-date sort shows no arrow on Name). Name sort compares the shown full name with `localeCompare` (`sensitivity: 'base'`); every sort breaks ties by `id`. | AC5; hire-date sorting from the ticket's scope, offered without a sixth column (developer's choice); name as shown (developer's choice). | Hire date column header (declined); sort by last name, shown as "Patel, Maya" (declined). |
| D7 | Paging: `mat-paginator`, 5 rows per page by default, choices 5, 10, 20; Material's default range label ("1 – 5 of 8"). Any change to search, a filter, the sort or the page size returns to the first page. Seed data stays at 8 employees. | AC1; paging visible with 8 employees (developer's choice). | 30 seed employees at 10 per page (declined). |
| D8 | Empty state: a `*matNoDataRow` row reading "No employees found" (also when there are no employees at all); the paginator shows "0 of 0". A visually hidden `aria-live="polite"` region announces "N employees found" / "No employees found" after each change. | AC4; org Angular rule ANG-09 (results in an `aria-live` region). | — |
| D9 | Load error: if `getAll()` errors, the page shows "Employees couldn't be loaded. Try again later." instead of the controls and the table; the error isn't logged with any employee data. No loading indicator (the in-memory service emits synchronously; ANG-07's loading states arrive with a backend story, as TKT-1 decided). | Fail visibly with a generic message (error-handling convention). | Retry button (not needed for in-memory data). |
| D10 | Narrow screens (down to 360 px): the controls wrap and stack; the table sits in its own horizontally scrolling container (`overflow-x: auto`) with the Name column `sticky`. Same layout on every screen size. | Ticket constraint; one layout to build and test (developer's choice). | Stacked cards on phones (declined). |
| D11 | Search and filter state is component state only — not in the URL, not in browser storage. Leaving the page resets it. | Keeps names/emails typed into search out of the address bar, history and referrers (web security WEB-53 spirit); not asked for. | Query parameters (shareable links, but puts personal data in history). |
| D12 | No new packages: only already-installed Material 15 modules — `MatTableModule`, `MatSortModule`, `MatPaginatorModule`, `MatFormFieldModule`, `MatInputModule`, `MatSelectModule` — plus `ReactiveFormsModule` from `@angular/forms` (already a dependency). | Doesn't widen TKT-1's Angular 15 security exception (OSS rules). | — |
| D13 | Security: all employee data rendered by interpolation only; no `[innerHTML]`, no logging or storing of employee data; no new external requests. The PR's review notes ask for the security review the ticket requires. | Ticket's security consideration; TKT-1 mitigations. | — |
| D14 | No "Clear filters" button. | Not in the ticket. | A clear-all button (left for a later story). |

## Interfaces

No interfaces between repos — `my-first-project` is the only touched repo. The page uses one existing contract, unchanged:

| Contract | Provided by | Used by | Shape |
|---|---|---|---|
| `EmployeeService` (DI token) | `InMemoryEmployeeService`, via `app.config.ts` | `EmployeesPageComponent` | `getAll(): Observable<Employee[]>` — emits all employees once, then completes; `Employee` as in TKT-1. |

The new rules file (D2) is internal to `src/app/employees/`. Its shape, for the plan:

```ts
export type EmployeeSortOption = 'name-asc' | 'name-desc' | 'hire-date-desc' | 'hire-date-asc';
export interface EmployeeListFilter { search: string; department: string | null; status: EmployeeStatus | null; }
export function matchesEmployeeFilter(employee: Employee, filter: EmployeeListFilter): boolean;
export function sortEmployees(employees: readonly Employee[], option: EmployeeSortOption): Employee[]; // new array, ties by id
export function listDepartments(employees: readonly Employee[]): string[]; // distinct, A–Z
export function statusLabel(status: EmployeeStatus): string;
```

`null` department or status means "All". Exact names may be adjusted in the plan as long as the behaviour above holds.

## Testing

Karma + Jasmine in headless Chrome (`npm test`); no test calls anything outside the browser; debounce tested with `fakeAsync`/`tick` (fake timers, never real waits). Test data uses the fictional seed or `example.com` values only.

- **Rules file** (`employee-list-rules.spec.ts`): search matches first name, last name, "first last" substrings and email, case-insensitive and trimmed; empty search matches all; department and status filters, alone and combined with search; `null` means all; each sort option orders correctly, ties broken by `id`, input not mutated; `listDepartments` returns distinct A–Z; `statusLabel` for all three statuses.
- **Page** (`employees-page.component.spec.ts`, with `EmployeeService` provided by a stub or the in-memory service):
  - AC1: the table shows Name, Email, Department, Job title and Status headers; the first page shows 5 rows sorted Name A–Z; the paginator reads "1 – 5 of 8" and offers 5, 10, 20.
  - AC2: typing part of a name, then part of an email, leaves only matching rows (after 300 ms).
  - AC3: choosing a department, then a status, leaves only matching rows; combined with a search.
  - AC4: a search that matches nothing shows "No employees found" and the live region says so.
  - AC5: clicking the Name header sorts Z–A, clicking again A–Z; the "Sort by" select follows; choosing Newest/Oldest hires orders by hire date; clicking Name afterwards returns to A–Z.
  - Going to page 2, then changing the search, a filter, the sort or the page size, returns to page 1.
  - `getAll()` erroring shows "Employees couldn't be loaded. Try again later." and no table.
  - The live region announces the count after a change.
- `npm run lint` (accessibility rules), `npm test`, `npm run build` and `npx prettier --check .` pass before the PR.
- **Manual** (PR "How to test"): `npm start`, open `/employees` at 360 px wide — controls stack, the table scrolls sideways with Name pinned.

## Out of scope

- Creating, editing or deleting employees; export of the list.
- A Hire date column; a "Clear filters" button; keeping filters in the URL or across visits.
- Any change to `EmployeeService`, `InMemoryEmployeeService`, the seed data or the `Employee` model.
- A backend, `HttpClient`, loading indicators, server-side paging (see D1's consequence: a backend story must rework this page or serve the whole list).
- Upgrading Angular beyond 15.
