# TKT-3 — Add and edit an employee — design

## Summary for product

**What the customer can do**
- Add a new employee from the Employees page by filling in a form.
- Edit an existing employee's details from the same list.
- Fix mistakes before saving: the form points out what's missing or wrong, field by field.

**What they'll see**
- An "Add employee" button above the employee list, and an "Edit" button at the end of every row in a new "Actions" column.
- An "Add employee" page and an "Edit employee" page with the same form: First name, Last name, Email, Department, Job title, Hire date and Status, plus "Save" and "Cancel" buttons. On the Edit page the form is already filled in with the person's current details.
- Department is picked from a list (Engineering, Finance, People, Sales). Status is picked from Active, On leave or Inactive, and starts as Active when adding someone. Hire date can be picked from a calendar or typed.
- A short message under any field that's empty or wrong (for example "Enter a valid email, like name@example.com"), shown once you leave the field or when you press Save.
- "Another employee already uses this email." under Email when the email is taken.
- After saving: back on the Employees list, opened on the page where that person appears, with their row briefly highlighted, and a short message at the bottom of the screen — "Employee added" or "Changes saved".
- "Employee not found" with a "Go to Employees" link when the Edit page is opened for someone who doesn't exist.

**Rules and limits**
- Every field is required. A field holding only spaces counts as empty, and spaces at the start or end are removed.
- First and last name can be up to 50 characters, job title up to 100, email up to 254. Email must look like name@domain.tld.
- No two employees can share an email. Upper and lower case count as the same ("Maya.Patel@example.com" is taken if "maya.patel@example.com" exists). When editing, keeping the person's own email is fine.
- Hire date can be in the past or the future, so someone can be added before their first day.
- Nothing is saved when anything is wrong; pressing Save then shows every problem and moves to the first one.
- Cancel goes back to the list without saving and without asking.
- Added and edited employees are kept only while the app is open: reloading or closing the page brings back the original 8 sample employees. Nothing is written to the browser's storage.

**Not included**
- Deleting employees; photo or document upload.
- An employee details page (TKT-4).
- A warning about unsaved changes when leaving the form.
- Adding new departments from the app.
- Keeping changes after the page is reloaded.

**Decisions that affect the product**
- Changes last only until the page reloads, so no personal data is stored in the browser.
- Each row gets its own "Edit" button, so clicking a row stays free for the details page planned next.
- Departments come from a fixed list, so the Department filter on the list stays tidy; a new department needs a small code change.
- Hire dates in the future are allowed, for people who haven't started yet.
- After saving, the list jumps to the page holding that person and highlights them, so they're always on screen.
- The duplicate-email check happens when Save is pressed, not while typing.

## Context

`my-first-project` is the Angular 15 + Angular Material 15 app from TKT-1 (`250ddea`) with the searchable, filterable, sortable, paged Employees list from TKT-2 (`ef79908`). Data comes from the abstract `EmployeeService`, which today has only `getAll(): Observable<Employee[]>`; its provider `InMemoryEmployeeService` returns a fresh copy of the 8 fictional `EMPLOYEE_SEED` employees on every call, so nothing can be saved. `Employee` has `id`, `firstName`, `lastName`, `email`, `department`, `jobTitle`, `hireDate` (`YYYY-MM-DD`) and `status` (`'active' | 'on-leave' | 'inactive'`).

**Project Context** (the repo has no `CLAUDE.md` and no `.claude/` folder; its rules come from `README.md` and the TKT-1/TKT-2 designs in `docs/specs/`), which wins over the generic `.claude/conventions/design/` files where they differ: standalone components, `OnPush`, `inject()`, Observables + `async` pipe (no signals), Angular 15 template syntax, Angular 15 CLI file names (`*.component.ts`, `employee-form-rules.ts` — over the architecture convention's camelCase file names), Karma + Jasmine in headless Chrome, angular-eslint accessibility rules, plain logic outside components (ANG-04), accessible forms with errors announced (ANG-09), and the Angular 15 security exception's mitigations — no `HttpClient`, SSR or i18n; never `[innerHTML]` or `bypassSecurityTrust*`; user data rendered by interpolation only.

The ticket asks for a validated reactive form for create and edit, inline errors, success feedback and a return to the list, with email unique among employees. It handles personal data and asks for a security review before merge. Its open question (is there a backend?) is answered by its own assumption: mock data behind the swappable service; a backend story will replace the in-memory service. TKT-4 (next) plans to make a row click open a details page.

## Repos

| Order | Repo | What changes |
|---|---|---|
| 1 | my-first-project | `EmployeeService` gains `getById`, `create`, `update`; the in-memory service keeps a working copy and enforces unique emails; new shared employee form, Add and Edit pages and routes; Employees list gets an "Add employee" button, an Actions column with Edit, and the saved-row jump and highlight; README updated. Carries this design and the plan. |

## Decisions made during design

| # | Decision | Why | Alternatives considered |
|---|---|---|---|
| D1 | Retention (DATA-03): added and edited employees live only in the in-memory service's working copy, from app start until the page is reloaded or closed. Nothing is written to `localStorage`, `sessionStorage`, IndexedDB or cookies. | Developer's choice; matches the ticket's mock-data assumption; no personal data at rest in the browser (WEB-53). | Persist across visits in browser storage — needs Web Crypto encryption with a key not stored beside it (WEB-53/54), and with no sign-in there's no key source (declined). |
| D2 | `EmployeeService` (abstract class, DI token) gains `getById`, `create`, `update` (see Interfaces). `InMemoryEmployeeService` holds a private `Employee[]` copied from `EMPLOYEE_SEED` once, when it is created (one instance per app, from `app.config.ts`); every method hands out copies; a new id is the highest existing id + 1. | One swap point for a future HTTP service (TKT-1 D5); callers can't change the store. | A separate store service next to `EmployeeService` (two places to swap). |
| D3 | Email uniqueness is enforced in the service on `create`/`update`: same email after trimming, compared case-insensitively, on a different employee → the call errors with `DuplicateEmailError` and nothing changes. Checked when Save is pressed, not while typing. | Approach A (developer's choice): the rule sits where a future backend also enforces it (409); AC6 checks on submit. | B: the form checks for a duplicate itself (rule only in the UI — declined); an as-you-type async validator (extra calls, races — not needed). |
| D4 | One shared `EmployeeFormComponent` used by two thin lazy route pages, `AddEmployeePageComponent` (`employees/new`) and `EditEmployeePageComponent` (`employees/:id/edit`). | Approach A: each page is small and tested on its own; the form is written once. | C: one page component switching on the route (declined — branchy, harder to test). |
| D5 | Fields and rules: all seven required; text values trimmed and a spaces-only value counts as empty; first and last name max 50, job title max 100, email max 254 characters; email must match `^[^\s@]+@[^\s@]+\.[^\s@]+$` after trimming; Department is a select over the fixed list Engineering, Finance, People, Sales; Status is a select over Active, On leave, Inactive, starting as Active on Add; Hire date uses the Material datepicker with `MatNativeDateModule`, past or future, typed dates read in the browser's locale (hint "MM/DD/YYYY"). Plain rules live in `src/app/employees/employee-form-rules.ts`. | Developer accepted; ANG-04 (plain logic outside components); fixed departments and future hire dates are the developer's choices. | Free-text department with suggestions (typos create new filter values — declined); hire date today or earlier only (blocks pre-start onboarding — declined). |
| D6 | Errors show under each field (`mat-error`) once the field has been touched, or on Save. Save with any invalid field marks all fields touched, emits nothing and moves focus to the first invalid field. Save is disabled while a save is in progress (ANG-07). Cancel returns to `/employees` with no confirmation. | AC1, AC2; ANG-09 accessibility. | An "unsaved changes" prompt (not asked for). |
| D7 | The list gets an "Add employee" button (to `/employees/new`) and a last column "Actions" with an "Edit" button per row (to `/employees/<id>/edit`, `aria-label` "Edit <first> <last>"). Row clicks are left free. This changes TKT-2 D3's five columns to six. | Developer's choice; TKT-4 plans row click → details. | The name as a link to Edit (clashes with TKT-4 — declined). |
| D8 | After a save, the page opens a snackbar ("Employee added" / "Changes saved", 4 seconds) and navigates to `/employees` with navigation state `{ savedEmployeeId: <id> }` — never a query parameter. The list, starting with empty search and filters and the default sort, opens the paginator page holding that employee and highlights the row with a 3-second CSS fade (a steady highlight when the user prefers reduced motion). With no or an unknown `savedEmployeeId`, the list opens on page 1 as before. | AC3/AC5 "return to the list showing the new employee"; developer's choice; only the numeric id travels. | Plain list on page 1 with a message naming the person (they may be off-screen — declined). |
| D9 | Edit page for an id that's not a positive whole number, or that `getById` returns `null` for: shows "Employee not found" and a "Go to Employees" link, no form. The route itself is `employees/:id/edit`, so `/employees/123` (no `/edit`) still shows "Page not found". | Consistent with the app's not-found page; TKT-4 owns `/employees/:id`. | Redirect to the list (hides the mistake). |
| D10 | Typed errors in `src/app/core/employees/employee-errors.ts`: `DuplicateEmailError` and `EmployeeNotFoundError` (extend `Error`, fixed messages with no personal data). They correspond to 409 and 404 for a future backend. | The error-handling convention's specific error types, adapted to a frontend with no HTTP. | The convention's full `AppError` hierarchy (built for an API; nothing else here would use it). |
| D11 | No new packages: `MatDatepickerModule`, `MatNativeDateModule`, `MatSnackBarModule`, `MatButtonModule`, `MatSelectModule`, `MatInputModule`, `MatFormFieldModule` are all in the installed `@angular/material` 15.2, plus `ReactiveFormsModule`. | Doesn't widen the Angular 15 security exception (OSS rules). | — |
| D12 | Security: personal data (first and last name, email, job title, department, hire date, status) flows form → in-memory service → list only; never logged (no `console.*` with employee data), never stored in the browser, never in the URL — only the numeric id in the route and navigation state; rendered by interpolation only; only the seven fields are kept (DATA-01, DATA-02). The PR asks for the security review the ticket requires. | Ticket's security consideration; TKT-1 mitigations; WEB-53; DATA-01/02/03. | — |

## Architecture

Unchanged shape: a standalone Angular 15 single-page app, lazy-loaded routes, one `EmployeeService` provider in `app.config.ts`. New and changed files (all relative to the repo root):

```
src/app/
├── app.routes.ts · app.routes.spec.ts            + employees/new, employees/:id/edit
├── core/employees/
│   ├── employee.model.ts                          + EmployeeDraft
│   ├── employee.service.ts                        + getById, create, update
│   ├── employee-errors.ts                         new: DuplicateEmailError, EmployeeNotFoundError
│   └── in-memory-employee.service.ts · .spec.ts   working copy, id assignment, unique email
└── employees/
    ├── employee-form-rules.ts · .spec.ts          new: plain validation and conversion rules
    ├── employee-form.component.ts · .html · .scss · .spec.ts   new: shared form
    ├── add-employee-page.component.ts · .html · .spec.ts       new
    ├── edit-employee-page.component.ts · .html · .spec.ts      new
    └── employees-page.component.*                 Add button, Actions column, saved-row jump and highlight
README.md                                          Employees page, pages, data-source contract
```

Exact file names inside `employees/` may be adjusted by the plan if the behaviour holds.

## Components

- **`EmployeeDraft`** (`employee.model.ts`) — `Omit<Employee, 'id'>`.
- **`EmployeeService`** (abstract) — adds `getById`, `create`, `update` (Interfaces).
- **`InMemoryEmployeeService`** — private working list copied from `EMPLOYEE_SEED` once; `getAll` copies the working list; `getById` returns a copy or `null`; `create` checks the email (D3), assigns `max(id) + 1`, stores a copy, returns a copy; `update` errors with `EmployeeNotFoundError` for an unknown id, checks the email against the other employees, replaces the record, returns a copy. Every method uses `defer`, emits once and completes. `EMPLOYEE_SEED` is never mutated.
- **`employee-form-rules.ts`** — plain, Angular-free: the fixed department list (`EMPLOYEE_DEPARTMENTS`), the max lengths as named constants, `isBlank(value)`, `isValidEmail(value)`, `toIsoDate(date)` and `fromIsoDate(iso)` using local date parts (no UTC shift), and `toEmployeeDraft(formValue)` (trims every text value, converts the date). Thin Angular validator wrappers may sit next to them (e.g. a "required after trim" validator).
- **`EmployeeFormComponent`** (standalone, OnPush) — a `FormGroup` with the seven controls and D5's validators; `@Input() employee: EmployeeDraft | null` (null on Add → Status Active, others empty; set → pre-filled); `@Input() isSaving: boolean`; `@Input() isDuplicateEmail: boolean` (sets a `duplicateEmail` error on the Email control, cleared when the Email value changes); `@Output() save: EventEmitter<EmployeeDraft>`; `@Output() cancel: EventEmitter<void>`. Save (type submit) with an invalid form marks all touched and focuses the first invalid control; valid → emits `toEmployeeDraft(value)`. Error texts below.
- **`AddEmployeePageComponent`** — `<h1>Add employee</h1>` + the form. On `save`: `create`; success → snackbar "Employee added", navigate to `/employees` with `{ savedEmployeeId }`; `DuplicateEmailError` → `isDuplicateEmail = true`; other error → "The employee couldn't be saved. Try again." (`role="alert"`). On `cancel` → `/employees`.
- **`EditEmployeePageComponent`** — `<h1>Edit employee</h1>`. Reads `:id`; invalid or `getById` → `null` → "Employee not found" + `routerLink="/employees"` "Go to Employees"; `getById` error → "The employee couldn't be loaded. Try again later."; otherwise the form pre-filled. On `save`: `update`; success → snackbar "Changes saved", navigate with `{ savedEmployeeId }`; `DuplicateEmailError` → duplicate flag; `EmployeeNotFoundError` or other error → the generic save message.
- **`EmployeesPageComponent`** (changed) — "Add employee" button (`mat-flat-button`, `routerLink="/employees/new"`) shown with the loaded list; `displayedColumns` gains `actions` (header "Actions", a `mat-button` "Edit" per row with `aria-label="Edit {{first}} {{last}}"` and `routerLink`); reads `savedEmployeeId` from navigation state (`Router.getCurrentNavigation()?.extras.state` at construction, or `history.state`), and once the data and paginator are ready finds the employee's index in the sorted, filtered data, sets the paginator's page index and adds a `saved-row` class to that row (CSS keyframe fade, 3 s; under `prefers-reduced-motion: reduce` a steady background with no animation).
- **Routes** — before `**`: `{ path: 'employees/new', title: 'Add employee', loadComponent: … }`, `{ path: 'employees/:id/edit', title: 'Edit employee', loadComponent: … }`.

**Form copy** (exact):

| Field | Label | Errors |
|---|---|---|
| First name | First name | "Enter a first name" · "First name can be at most 50 characters" |
| Last name | Last name | "Enter a last name" · "Last name can be at most 50 characters" |
| Email | Email | "Enter an email" · "Enter a valid email, like name@example.com" · "Email can be at most 254 characters" · "Another employee already uses this email." |
| Department | Department | "Choose a department" |
| Job title | Job title | "Enter a job title" · "Job title can be at most 100 characters" |
| Hire date | Hire date (hint "MM/DD/YYYY") | "Enter a hire date" · "Enter a valid date" |
| Status | Status | "Choose a status" |

Buttons: "Save", "Cancel". Snackbar: "Employee added", "Changes saved". Status option labels reuse `statusLabel` from `employee-list-rules.ts`.

## Interfaces

No interfaces between repos — `my-first-project` is the only touched repo. The internal contracts this ticket changes or adds:

| Contract | Provided by | Used by | Shape |
|---|---|---|---|
| `EmployeeService` (DI token) | `InMemoryEmployeeService`, via `app.config.ts` | Employees list, Add page, Edit page | below |
| Error types | `core/employees/employee-errors.ts` | `InMemoryEmployeeService`, Add and Edit pages | `class DuplicateEmailError extends Error`, `class EmployeeNotFoundError extends Error` — fixed messages, no personal data |
| Navigation state to the list | Add and Edit pages | `EmployeesPageComponent` | `{ savedEmployeeId: number }` in `NavigationExtras.state`; absent → normal list |
| `EmployeeFormComponent` | `employees/` | Add and Edit pages | inputs `employee: EmployeeDraft \| null`, `isSaving: boolean`, `isDuplicateEmail: boolean`; outputs `save: EmployeeDraft`, `cancel: void` |

```ts
export type EmployeeDraft = Omit<Employee, 'id'>;

export abstract class EmployeeService {
  /** Every employee (the current working list), once, then completes. */
  abstract getAll(): Observable<Employee[]>;
  /** The employee, or null when none has this id; once, then completes. */
  abstract getById(id: number): Observable<Employee | null>;
  /** The saved employee with its new id; errors with DuplicateEmailError. */
  abstract create(draft: EmployeeDraft): Observable<Employee>;
  /** The updated employee; errors with DuplicateEmailError or EmployeeNotFoundError. */
  abstract update(id: number, draft: EmployeeDraft): Observable<Employee>;
}
```

Every method emits copies. A rejected `create`/`update` changes nothing. A future HTTP implementation keeps these shapes: duplicate email → 409 → `DuplicateEmailError`; unknown id → 404 → `null` from `getById`, `EmployeeNotFoundError` from `update`; uniqueness enforced by a unique constraint on the server.

## Data flow

1. **Add:** list → "Add employee" → `/employees/new` → form (Status Active) → Save → rules check → `create(draft)` → working list + new id → snackbar "Employee added" → `/employees` with `{ savedEmployeeId }` → the list's `getAll()` returns the working list → the list opens the page holding the new employee, row highlighted.
2. **Edit:** list → row "Edit" → `/employees/<id>/edit` → `getById(id)` → pre-filled form → Save → `update(id, draft)` → snackbar "Changes saved" → `/employees` with `{ savedEmployeeId }` → updated values shown, row highlighted.
3. **Duplicate email:** Save → `create`/`update` errors with `DuplicateEmailError` → nothing changes → the form stays filled and shows the error under Email until Email changes.
4. **Cancel:** → `/employees`, nothing saved, no highlight.
5. **Reload:** the service is created again from `EMPLOYEE_SEED`; all additions and edits are gone (D1).

## Error handling

- Field errors per the Form copy table; on Save with errors, nothing is emitted, every error shows and focus moves to the first invalid field (AC1, AC2).
- `DuplicateEmailError` → the Email error "Another employee already uses this email." (AC6); nothing saved.
- Any other `create`/`update` error (including `EmployeeNotFoundError` on update) → "The employee couldn't be saved. Try again." in a `role="alert"` element; the form keeps its values; Save is enabled again.
- `getById` error → "The employee couldn't be loaded. Try again later."; `null` or an invalid id → "Employee not found" with "Go to Employees".
- Errors are never logged with employee data, and the error classes' messages contain none. No loading indicator: the in-memory service answers synchronously (TKT-1/TKT-2); Save is still disabled while a save is pending so a backend can drop in.
- Security mitigations from TKT-1 stay: no `HttpClient`, SSR or i18n; no `[innerHTML]`/`bypassSecurityTrust*`; interpolation only.

## Testing

Karma + Jasmine in headless Chrome (`npm test`); fake timers only (`fakeAsync`/`tick`/`flush`); no calls outside the browser; fictional seed or `example.com` data only. Existing test stubs that implement only `getAll` (e.g. in `employees-page.component.spec.ts`) are updated to the full contract, and the list's column test expects the new Actions column.

- **Rules** (`employee-form-rules.spec.ts`): blank and spaces-only count as empty; valid emails (`a.b@example.com`) and invalid ones (`a@b`, `a b@example.com`, `@example.com`, `a@example.`); lengths at 50/51, 100/101, 254/255; `toIsoDate`/`fromIsoDate` round-trip with no timezone shift (including a date near midnight); `toEmployeeDraft` trims every text field.
- **Service** (`in-memory-employee.service.spec.ts`): starts with the seed; `create` returns id 9 and the new employee appears in `getAll`; duplicate email (exact, different case, surrounding spaces) errors with `DuplicateEmailError` and changes nothing; `update` changes the record, allows the employee's own email, errors on another's email and on an unknown id; `getById` returns a copy or `null`; changing returned objects never changes the store; `EMPLOYEE_SEED` is unchanged after creates and updates.
- **Form** (`employee-form.component.spec.ts`): AC1 — Save with required fields empty shows each "Enter…/Choose…" error, emits nothing, focuses the first invalid field; AC2 — invalid email shows the format error and Save emits nothing; spaces-only names are errors; max-length errors; Status starts Active when `employee` is null; AC4 — a given `employee` pre-fills every field; `isDuplicateEmail` shows the duplicate error, which clears when Email changes; a valid Save emits the trimmed draft with `hireDate` as `YYYY-MM-DD`; Save disabled while `isSaving`.
- **Add page**: AC3 — valid Save calls `create`, opens "Employee added", navigates to `/employees` with `{ savedEmployeeId }`; AC6 — `DuplicateEmailError` shows the duplicate error and does not navigate; another error shows the generic save message; Cancel navigates without saving.
- **Edit page**: AC4 — pre-filled from `getById`; AC5 — Save calls `update`, "Changes saved", navigates with the id; duplicate error; unknown id and non-numeric id → "Employee not found" with the link; load error message.
- **List**: the "Add employee" button links to `/employees/new`; each row's "Edit" button links to `/employees/<id>/edit` with `aria-label` "Edit <name>"; arriving with `savedEmployeeId` of an employee on page 2 shows page 2 with that row carrying the highlight class; an unknown id shows page 1 with no highlight.
- **Routes** (`app.routes.spec.ts`): `/employees/new` → "Add employee" heading and tab title "Add employee | Employee Management"; `/employees/1/edit` → "Edit employee"; `/employees/123` still "Page not found".
- **End to end** (`RouterTestingHarness` with the real `appConfig` providers): add "Zara Young" → the list shows her, highlighted (AC3); edit Maya Patel's job title → the list shows the new title (AC5); add with an existing email → error, list unchanged (AC6).
- `npm run lint`, `npm test`, `npm run build`, `npm run format:check` pass before the PR.
- **Manual** (PR "How to test"): `npm start`; add an employee with a future hire date; edit one; try a taken email in different case; reload and see the 8 sample employees again.

## Out of scope

- Deleting employees, a details page and row-click navigation (TKT-4); photo or document upload.
- Keeping changes across reloads; any browser storage; a backend, `HttpClient`, authentication.
- Adding or managing departments in the app; an as-you-type duplicate email check; an unsaved-changes prompt.
- Upgrading Angular beyond 15.
