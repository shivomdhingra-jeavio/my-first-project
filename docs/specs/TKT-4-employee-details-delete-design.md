# TKT-4 — View employee details and delete an employee — design

## Summary for product

**What the customer can do**
- Open any employee's details from the Employees list, by clicking their name or anywhere else on their row.
- Read every detail of that employee on one page.
- Delete the employee from the details page after confirming, for example when someone has left.

**What they'll see**
- On the Employees list, each person's name is now a link. Clicking anywhere else on the row also opens their details. The "Edit" button on each row still opens the Edit page.
- A details page headed with the person's name, listing First name, Last name, Email, Department, Job title, Hire date (written out, for example "March 11, 2019") and Status (Active, On leave or Inactive). Below the details are a "Delete" button and a "Back to Employees" link. The browser tab reads "Employee details".
- After pressing "Delete", a confirmation box: "Delete Maya Patel?" with the text "This removes them from the employee list. This can't be undone." and two buttons, "Cancel" and "Delete". "Cancel" is selected first, so pressing Enter by accident doesn't delete anyone.
- After confirming: the Employees list, without that person, and a short message at the bottom of the screen: "Employee deleted".
- After cancelling (with the button, the Escape key or a click outside the box): the box closes and the details page stays as it was.
- "Employee not found" with a "Go to Employees" link when the details page is opened for someone who doesn't exist, including someone just deleted.
- "The employee couldn't be deleted. Try again." if a delete fails. The person stays on their details page.

**Rules and limits**
- Deleting asks for confirmation every time and names the person being deleted.
- A deleted employee is gone from the list, their details page and their Edit page for as long as the app stays open. As with adding and editing (TKT-3), reloading the page brings back the original 8 sample employees.
- A new employee never gets the number of someone who was deleted, so an old link to a deleted person shows "Employee not found" and never shows someone else.
- The details page is read-only: changing details is still done from the "Edit" button on the list.

**Not included**
- Soft delete, archiving, undo or a history of deletions.
- Deleting several employees at once.
- An "Edit" button on the details page.
- Keeping deletions after the page is reloaded.

**Decisions that affect the product**
- The person's name is a link and the whole row is clickable, so mouse and keyboard users can both open the details.
- "Cancel" is the selected button in the confirmation box, so a stray Enter key never deletes anyone.
- After a delete, the list opens on its first page with its usual sorting, and the message confirms the delete.
- Employee numbers are never reused after a delete, so an old link never opens the wrong person.
- Deletions last until the page is reloaded, like every other change today. No employee data is stored in the browser.

## Context

`my-first-project` is the Angular 15 + Angular Material 15 app built by TKT-1 (`250ddea`), TKT-2 (`ef79908`) and TKT-3 (`211635f`, this ticket's base). The Employees page (`src/app/employees/employees-page.component.*`) shows a searchable, filterable, sortable, paged table with an Actions column holding a per-row "Edit" link. TKT-3 left row clicks free and the route `/employees/:id` unused for this ticket (TKT-3 D7, D9). Data comes from the abstract `EmployeeService` (`getAll`, `getById`, `create`, `update`). Its provider is `InMemoryEmployeeService`, which keeps a working copy of the 8 fictional `EMPLOYEE_SEED` employees until the page is reloaded and gives a new employee the highest existing id + 1. `EmployeeNotFoundError` and `DuplicateEmailError` live in `core/employees/employee-errors.ts`. `parseEmployeeId` (`employee-form-rules.ts`) and `statusLabel` (`employee-list-rules.ts`) already exist.

**Project Context.** The repo has no `CLAUDE.md` and no `.claude/` folder. Its rules come from `README.md` and the TKT-1/2/3 designs in `docs/specs/`, and they win over the generic `.claude/conventions/design/` files where the two differ:
- standalone components, `OnPush`, `inject()`, and Observables with the `async` pipe (no signals);
- Angular 15 template syntax and Angular 15 CLI file names (`*.component.ts`, `*-rules.ts`), which override the architecture convention's camelCase file names;
- Karma + Jasmine in headless Chrome;
- the angular-eslint accessibility rules, including `click-events-have-key-events` and `interactive-supports-focus`;
- plain logic outside components (ANG-04) and accessible, announced errors (ANG-09);
- the Angular 15 security exception's mitigations: no `HttpClient`, SSR or i18n; never `[innerHTML]` or `bypassSecurityTrust*`; user data rendered by interpolation only.

The repo already existed when this ticket started, so no org stack file applies (H-14).

The ticket asks for:
- a read-only details page;
- delete with a confirmation dialog naming the employee;
- not-found handling for an unknown id.

It handles personal data and asks for a security review before merge. Its open question (is there a backend?) is answered as in TKT-1/2/3: mock data behind the swappable service. Its constraint "Delete is permanent in the mock data store" holds for the life of the page: the store itself is in memory, and a reload restores the seed (TKT-3 D1, accepted by the developer for this ticket).

## Repos

| Order | Repo | What changes | Stack |
|---|---|---|---|
| 1 | my-first-project | `EmployeeService` gains `delete`. The in-memory service deletes and never reuses ids. New details page and route `employees/:id`, confirmation dialog, and row-link directive. The Employees list gets a name link and row click. README updated. Carries this design and the plan. | — |

## Decisions made during design

| # | Decision | Why | Alternatives considered |
|---|---|---|---|
| D1 | **Opening details from the list.** The name cell's text becomes a router link to `/employees/<id>`, which is the keyboard and screen-reader path. A new attribute directive, `appRowLink`, on each data row navigates to the same address on a primary mouse click anywhere else on the row. It ignores clicks whose target is inside an `a` or `button` (the name link and the Edit link keep their own behaviour) and clicks with a modifier key. Rows get `cursor: pointer`. Rows are not tab stops. | Developer's choice. A plain `(click)` on `<tr>` fails the repo's `click-events-have-key-events`/`interactive-supports-focus` lint rules. The name link already provides the keyboard path those rules protect, so the directive is a mouse convenience, not a bypass. | A focusable row (a tab stop per row with Enter to open; screen readers don't hear it as a link, and Enter on Edit would bubble). Declined. A "View" button beside Edit plus row click (a second button on every row). Declined. |
| D2 | **Details route and page.** Lazy route `{ path: 'employees/:id', title: 'Employee details', loadComponent: … }`, placed after `employees/new` and before `employees/:id/edit` and `**`. `EmployeeDetailsPageComponent` (standalone, OnPush) reads `:id` once from the snapshot via `parseEmployeeId`. It shows `<h1>{{firstName}} {{lastName}}</h1>`, a `<dl>` of the seven fields, a "Delete" button (`mat-flat-button`, `color="warn"`, `type="button"`) and a "Back to Employees" link (`routerLink="/employees"`). There is no Edit button. | AC1. The ticket says read-only. The tab title carries no personal data. The snapshot is enough because the page is never re-entered with another id from inside it (same as the Edit page). | An Edit button on the details page (not asked for; noted to the developer). |
| D3 | **Field display.** Labels and order: First name, Last name, Email, Department, Job title, Hire date, Status. The hire date is shown in en-US long form ("March 11, 2019"), computed from `YYYY-MM-DD` with local date parts (`fromIsoDate`), so there's no timezone shift. Status uses `statusLabel` ("Active", "On leave", "Inactive"). All values are rendered by interpolation. | AC1 "shows all their fields". Consistent with the form's labels and the list's status labels. | Showing the raw `YYYY-MM-DD` (less readable). |
| D4 | **Not found and load errors.** An id that isn't a positive whole number, or one `getById` returns `null` for, shows "Employee not found" and a "Go to Employees" link, with no details and no Delete. A `getById` error shows "The employee couldn't be loaded. Try again later." (`role="alert"`). The `<h1>` on these states is "Employee details". | AC2. Same wording and behaviour as the Edit page (TKT-3 D9). `/employees/123` now resolves here instead of "Page not found". | Redirect to the list (hides the mistake). |
| D5 | **Confirmation dialog.** `ConfirmDeleteDialogComponent` (standalone, OnPush) opened with Angular Material `MatDialog`. Data: `{ name: string }` (display name only). Title "Delete {{name}}?". Text "This removes them from the employee list. This can't be undone." Buttons "Cancel" (`mat-button`, `cdkFocusInitial`, closes with `false`) and "Delete" (`mat-flat-button`, `color="warn"`, closes with `true`). Escape and a backdrop click close it with no result, which counts as cancel. `aria-labelledby` points at the title. Focus returns to the Delete button on close (MatDialog default). | AC3 and AC5. Cancel focused first so a stray Enter never deletes. `@angular/material` 15.2 is already installed. | `window.confirm` (can't be styled or tested, and doesn't match the app). Not chosen. |
| D6 | **Delete flow.** On a `true` result the page calls `EmployeeService.delete(id)`. While the call is pending the Delete button is disabled (ANG-07). On success it opens the snackbar "Employee deleted" (4 seconds) and navigates to `/employees` with no navigation state, so the list opens on page 1 with the default view and no highlight. Any error shows "The employee couldn't be deleted. Try again." (`role="alert"`), re-enables Delete and stays on the page. | AC4. Matches TKT-3's snackbar pattern. A generic message carries no personal data. | Naming the person in the snackbar (no need, since the list visibly lacks them). |
| D7 | **Service contract.** `EmployeeService` gains `abstract delete(id: number): Observable<void>`. It emits once (`undefined`) and completes. An unknown id errors with `EmployeeNotFoundError` and changes nothing. A future HTTP implementation maps `DELETE /employees/{id}` → 204 to success and 404 to `EmployeeNotFoundError`. | One swap point (TKT-1 D5). Reuses TKT-3's error types. | Returning the deleted `Employee` (no caller needs it). |
| D8 | **Ids are never reused.** `InMemoryEmployeeService` keeps a private `nextId`, set once to the highest seed id + 1 and incremented on every `create`. `delete` never lowers it. | After deleting the newest employee, "highest id + 1" would give the next new employee the deleted person's id, and an old link would open the wrong person. Matches how a backend's identity column behaves. | Keep highest id + 1. Declined. |
| D9 | **Retention (DATA-03).** Unchanged from TKT-3 D1: the working list lives in memory until the page is reloaded or closed. A delete removes the record from that list, so nothing about the deleted person remains in the app. Nothing is written to `localStorage`, `sessionStorage`, IndexedDB or cookies. | Developer accepted ("a delete lasts until reload"). No personal data at rest in the browser (WEB-53). | Persisting deletions in browser storage (rejected for the same reason as TKT-3 D1). |
| D10 | **Security.** Personal data flows service → details page and dialog only. Only the numeric id appears in the URL and route. The name is never put in the tab title, never logged (no `console.*` with employee data), never stored, and is rendered by interpolation only. The dialog receives only the display name (DATA-01/02). No new packages (OSS rules; no widening of the Angular 15 exception). The PR asks for the security review the ticket requires. | Ticket's security consideration, TKT-1 mitigations, DATA-01/02/03, WEB-53. | — |

## Architecture

The shape is unchanged: a standalone Angular 15 single-page app, lazy-loaded routes, and one `EmployeeService` provider in `app.config.ts`. New and changed files (paths relative to the repo root):

```
src/app/
├── app.routes.ts · app.routes.spec.ts             + employees/:id (Employee details)
├── core/employees/
│   ├── employee.service.ts                         + delete(id)
│   └── in-memory-employee.service.ts · .spec.ts    delete; nextId counter (never reused)
└── employees/
    ├── employee-details-page.component.ts · .html · .scss · .spec.ts   new
    ├── confirm-delete-dialog.component.ts · .html · .spec.ts           new
    ├── row-link.directive.ts · .spec.ts                                new: appRowLink
    ├── employee-details-rules.ts · .spec.ts                            new: plain display helpers (hire date text, full name)
    └── employees-page.component.*                  name link, appRowLink on rows, pointer cursor
README.md                                           details page, delete, data-source contract (five methods)
```

The plan may adjust exact file names inside `employees/` as long as the behaviour holds. Test stubs that implement `EmployeeService` (for example in the list, Add and Edit page specs) gain `delete`.

## Components

- **`EmployeeService`** (abstract): adds `delete(id: number): Observable<void>` (Interfaces).
- **`InMemoryEmployeeService`**:
  - `private nextId = max(seed ids) + 1`;
  - `create` uses and increments `nextId` instead of computing the highest id + 1;
  - `delete(id)` uses `defer`. An unknown id → `throwError(() => new EmployeeNotFoundError())`. Otherwise it removes the record from the working list and emits `undefined` once.
  
  `EMPLOYEE_SEED` is never changed.
- **`employee-details-rules.ts`** (plain, Angular-free, ANG-04):
  - `formatHireDate(iso: string): string` returns en-US long form ("March 11, 2019") from local date parts. It reuses `fromIsoDate`, or uses an equivalent fixed month-name table so the output doesn't depend on the browser locale.
  - `fullName(employee): string` returns `"<first> <last>"`.
- **`EmployeeDetailsPageComponent`** (standalone, OnPush, lazy):
  - **Load:** `id = parseEmployeeId(snapshot :id)`. `view$` emits one of `{ status: 'loaded'; employee }`, `{ status: 'not-found' }` (invalid id or `null`) or `{ status: 'error' }` (load error), built like the Edit page's.
  - **Loaded view:** `<h1>` full name, then a `<dl>` with the seven `<dt>`/`<dd>` pairs (D3), the "Delete" button and the "Back to Employees" link. An `isDeleting` flag disables Delete, and a `hasDeleteError` flag shows the alert (D6).
  - **`onDelete(employee)`:** opens the dialog with `{ name: fullName(employee) }`. `afterClosed()` → `true` → `delete(id)` → success: snackbar + `router.navigate(['/employees'])`. Error: `hasDeleteError = true`, `isDeleting = false`, `markForCheck()`. Anything other than `true` → nothing.
- **`ConfirmDeleteDialogComponent`** (standalone, OnPush): injects `MAT_DIALOG_DATA` (`{ name: string }`) and uses `MatDialogModule` (`mat-dialog-title`, `mat-dialog-content`, `mat-dialog-actions`, `[mat-dialog-close]`). Buttons have `type="button"`. Copy is per D5.
- **`RowLinkDirective`** (`[appRowLink]`, standalone):
  - Input: the router commands (e.g. `['/employees', employee.id]`).
  - `@HostListener('click', ['$event'])` navigates with `Router.navigate`, but only for `button === 0` with no Ctrl/Meta/Shift/Alt key, and only when the event target isn't inside an `a`, `button` or `input` within the host (`closest`).
  - Adds a host class for `cursor: pointer`.
  - It adds no `tabindex` and no role. The keyboard path is the name link.
- **`EmployeesPageComponent`** (changed):
  - **Name cell:** becomes `<a [routerLink]="['/employees', employee.id]">{{ employee.firstName }} {{ employee.lastName }}</a>`. The sticky column, its white background and the Name sort header are unchanged.
  - **Rows:** `<tr mat-row …>` gains `[appRowLink]="['/employees', row.id]"`. The `saved-row` class is kept.
  - **Imports:** `RowLinkDirective`.
- **Routes:** add `{ path: 'employees/:id', title: 'Employee details', loadComponent: () => import('./employees/employee-details-page.component').then((m) => m.EmployeeDetailsPageComponent) }` before `employees/:id/edit` and `**`.

**Copy** (exact):

| Where | Text |
|---|---|
| Tab title | "Employee details \| Employee Management" |
| Details heading | the employee's full name; "Employee details" on not-found and error states |
| Field labels | First name, Last name, Email, Department, Job title, Hire date, Status |
| Buttons / links | "Delete", "Back to Employees", "Go to Employees" |
| Not found | "Employee not found" |
| Load error | "The employee couldn't be loaded. Try again later." |
| Dialog | title "Delete <First> <Last>?"; text "This removes them from the employee list. This can't be undone."; buttons "Cancel", "Delete" |
| Snackbar | "Employee deleted" |
| Delete error | "The employee couldn't be deleted. Try again." |

## Interfaces

There are no interfaces between repos, because `my-first-project` is the only touched repo. The internal contracts this ticket changes or adds:

| Contract | Provided by | Used by | Shape |
|---|---|---|---|
| `EmployeeService` (DI token) | `InMemoryEmployeeService`, via `app.config.ts` | list, Add, Edit and Details pages | below |
| `EmployeeNotFoundError` (existing) | `core/employees/employee-errors.ts` | `InMemoryEmployeeService.update`/`delete`, Edit and Details pages | unchanged: fixed message, no personal data |
| Details route | `app.routes.ts` | list name link, `appRowLink` | `/employees/<positive integer id>`; anything else under `employees/:id` shows "Employee not found" |
| `ConfirmDeleteDialogComponent` | `employees/` | Details page | `MatDialog.open(ConfirmDeleteDialogComponent, { data: { name: string } })`; `afterClosed(): Observable<boolean \| undefined>`; only `true` confirms |
| `appRowLink` directive | `employees/row-link.directive.ts` | Employees list rows | input: router commands (`unknown[]`); mouse primary click only; ignores clicks inside `a`/`button`/`input` and modified clicks |

```ts
export abstract class EmployeeService {
  abstract getAll(): Observable<Employee[]>;
  abstract getById(id: number): Observable<Employee | null>;
  abstract create(draft: EmployeeDraft): Observable<Employee>;
  abstract update(id: number, draft: EmployeeDraft): Observable<Employee>;
  /** Removes the employee; emits once, then completes. Errors with EmployeeNotFoundError (unknown id); then nothing changes. */
  abstract delete(id: number): Observable<void>;
}
```

A future HTTP implementation keeps this shape: `DELETE /employees/{id}` → 204 → success; 404 → `EmployeeNotFoundError`; and ids are never reused by the server.

## Data flow

1. **Open details:** list → click the name (or the row outside Edit) → `/employees/<id>` → `parseEmployeeId` → `getById(id)` → details shown (AC1).
2. **Unknown id:** `/employees/999` or `/employees/abc` → "Employee not found" + "Go to Employees" (AC2).
3. **Delete, confirmed:** Delete → dialog "Delete <name>?" (AC3) → Delete → `delete(id)` → working list without them → snackbar "Employee deleted" → `/employees` → `getAll()` → list without them (AC4).
4. **Delete, cancelled:** Delete → dialog → Cancel, Escape or backdrop → dialog closes, no service call, page unchanged (AC5).
5. **After a delete:** that person's details and Edit pages show "Employee not found". A new employee gets the next never-used id (D8).
6. **Reload:** the service is recreated from `EMPLOYEE_SEED`, so deleted sample employees return (D9).

## Error handling

- Invalid id or `getById` → `null` → "Employee not found" with "Go to Employees". A `getById` error → the load-error alert. Neither shows Delete.
- A `delete` error, including `EmployeeNotFoundError`, shows "The employee couldn't be deleted. Try again." in a `role="alert"` element. Delete is enabled again and the page stays.
- A dialog closed with anything other than `true` does nothing.
- Errors are never logged with employee data. The error classes' messages contain none. There is no loading indicator, because the in-memory service answers synchronously. Delete is still disabled while a delete is pending, so a backend can drop in (ANG-07).
- Security mitigations from TKT-1 stay: no `HttpClient`, SSR or i18n; no `[innerHTML]`/`bypassSecurityTrust*`; interpolation only.

## Testing

Tests run with Karma + Jasmine in headless Chrome (`npm test`):
- fake timers only (`fakeAsync`/`tick`/`flush`);
- no calls outside the browser;
- fictional seed or `example.com` data only;
- every existing `EmployeeService` stub gains `delete`.

- **Service** (`in-memory-employee.service.spec.ts`):
  - `delete(8)` emits once and completes, and `getAll` then has 7 employees without id 8;
  - `delete(99)` errors with `EmployeeNotFoundError` and changes nothing;
  - deleting twice → the second call errors;
  - `getById` of a deleted id → `null`;
  - `update` of a deleted id → `EmployeeNotFoundError`;
  - after `delete(8)`, `create` returns id 9, not 8 (D8);
  - `EMPLOYEE_SEED` is unchanged after a delete;
  - the existing create-id tests still pass.
- **Rules** (`employee-details-rules.spec.ts`):
  - `formatHireDate('2019-03-11')` → "March 11, 2019";
  - first and last day of a year, and `2024-02-29`;
  - no timezone shift near midnight;
  - `fullName`.
- **Details page:**
  - AC1: every label and value for Maya Patel, hire date "March 11, 2019", status "Active", "On leave" for an on-leave employee;
  - heading is the full name;
  - "Back to Employees" links to `/employees`;
  - AC2: unknown id (`99`) and invalid ids (`abc`, `0`, `-1`, `1.5`) → "Employee not found" with "Go to Employees", no Delete;
  - load error → the alert;
  - Delete disabled while deleting;
  - delete error → the delete alert, still on the page.
- **Dialog:**
  - AC3: the title names the person ("Delete Maya Patel?") and the text is as specified;
  - Cancel has initial focus;
  - Cancel closes with `false` and Delete with `true`.
- **Details page with dialog:**
  - AC4: confirming calls `delete(id)`, opens "Employee deleted" and navigates to `/employees`;
  - AC5: Cancel, Escape or backdrop → no `delete` call, no navigation, details still shown.
- **Row link directive:**
  - a primary click on a cell navigates to the commands;
  - a click on an inner `a` or `button` doesn't;
  - a Ctrl/Meta-click or a middle click doesn't.
- **List:**
  - each name is a link to `/employees/<id>`;
  - clicking a row's email cell navigates to that employee's details;
  - clicking the row's Edit link opens `/employees/<id>/edit` only;
  - the existing column, sort, filter, paging and highlight tests still pass.
- **Routes** (`app.routes.spec.ts`):
  - `/employees/1` → Maya Patel's details, with tab title "Employee details | Employee Management";
  - `/employees/123` → "Employee not found" (replaces the old "Page not found" expectation);
  - `/employees/1/edit` is unchanged;
  - an unrelated unknown path is still "Page not found".
- **End to end** (`RouterTestingHarness` with the real `appConfig` providers):
  - list → click Maya Patel → details (AC1);
  - Delete → dialog names her (AC3) → confirm → the list has 7 employees and no Maya (AC4);
  - Delete → Cancel → details unchanged and the list still has 8 (AC5);
  - `/employees/999` → not found (AC2).
- `npm run lint`, `npm test`, `npm run build` and `npm run format:check` pass before the PR.
- **Manual** (PR "How to test"):
  1. Run `npm start`.
  2. Click a name, then click a row outside the name and the Edit button.
  3. Use Tab and Enter on a name.
  4. Delete someone and cancel, then delete them and confirm.
  5. Open their old address and see "Employee not found".
  6. Add someone and check they don't get the deleted person's number.
  7. Reload and see the 8 sample employees again.

## Out of scope

- Soft delete, archiving, undo or audit history; bulk delete.
- An Edit button on the details page; editing from the details page.
- Keeping deletions or other changes across reloads, any browser storage, a backend, `HttpClient` or authentication.
- Upgrading Angular beyond 15.
