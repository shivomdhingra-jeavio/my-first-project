# my-first-project

My first project (Agentic SDLC)

## Employee Management app shell

An Angular 15 single-page app that provides the shell for employee management: a header, a side navigation (Employees), a router outlet, an Employees page listing every employee in a searchable, filterable, sortable, paged table, a "Page not found" page, and a swappable employee data service backed by 8 made-up sample employees. Employees can be added, edited, viewed and deleted; changes, deletes included, last until the page is reloaded (nothing is written to browser storage, and the 8 sample employees return on reload). Nothing is loaded from other websites.

## Prerequisites

- Node.js `>=18.10` (verified on Node 22) and npm
- A local Chrome, for the unit tests (set `CHROME_BIN` if it is not on the path)

## Setup

```bash
npm install
```

## Run

```bash
npm start
```

Open http://localhost:4200. The app lands on the Employees page.

## Test, lint, format, build

```bash
npm test              # Karma + Jasmine, headless Chrome, single run
npm run lint          # angular-eslint (including accessibility rules)
npm run format:check  # Prettier
npm run build         # production build into dist/
```

## Employees page

- Search by part of a name or email (applied after a 300 ms pause).
- Filter by Department and by Status; the search and both filters combine.
- Sort by Name A–Z, Name Z–A, Newest hires or Oldest hires from the Sort by menu. The Name column header also toggles A–Z / Z–A.
- 5 rows per page (choices 5, 10, 20). Changing the search, a filter, the sort or the page size returns to the first page.
- "No employees found" is shown when nothing matches.
- The search and filters are not kept in the address bar.
- An "Add employee" button above the list opens the Add page.
- An Actions column has an "Edit" button on every row that opens that employee's Edit page.
- After a save, the list opens on the page holding the saved employee and highlights the row for a few seconds.
- Each name links to that employee's details; a click anywhere else on the row opens them too (Edit still opens Edit).

## Add and edit an employee

- Pages: `/employees/new` (Add employee) and `/employees/:id/edit` (Edit employee, pre-filled). An unknown or invalid id shows "Employee not found" with a link back to the list.
- Seven fields, all required: First name, Last name, Email, Department (Engineering, Finance, People or Sales), Job title, Hire date (past or future) and Status (Active by default on Add).
- Text is trimmed and spaces-only counts as empty. Maximum lengths: names 50, job title 100, email 254. Email must look like name@domain.tld.
- Errors show under each field on leaving it; Save with errors shows them all, focuses the first and saves nothing.
- The email must be unique among employees: the check ignores case and surrounding spaces, is done on Save and excludes the employee being edited.
- Cancel returns to the list without a prompt. A successful save shows "Employee added" or "Changes saved" and returns to the list.

## Employee details and delete

- Page: `/employees/:id` (tab "Employee details") shows the seven fields, with the hire date written out ("March 11, 2019").
- "Delete" asks "Delete <name>?" with Cancel selected first. Escape or a click outside cancels.
- Confirming returns to the list with "Employee deleted".
- An unknown or invalid id shows "Employee not found" with "Go to Employees".
- Ids are never reused after a delete.

## Layout of `src/app/`

- `app.component.*`, `app.config.ts`, `app.routes.ts`: the shell (toolbar, side navigation, router outlet), providers and routes
- `core/employees/`: the `Employee` model, the abstract `EmployeeService`, the in-memory implementation, its seed data and `employee-errors.ts` (`DuplicateEmailError`, `EmployeeNotFoundError`)
- `core/page-title.strategy.ts`: tab titles (`<page> | Employee Management`)
- `employees/`: the Employees page (lazy-loaded) and `employee-list-rules.ts`, its plain matching, sorting and label rules; `employee-form-rules.ts` and `employee-form-validators.ts` (form rules and validators); `employee-form.component.*` (the shared form); `add-employee-page.component.*` and `edit-employee-page.component.*` (the two lazy-loaded pages); `employee-details-page.component.*` (the lazy-loaded details page), `confirm-delete-dialog.component.*`, `row-link.directive.ts` (`appRowLink`) and `employee-details-rules.ts`
- `not-found/`: the "Page not found" page (lazy-loaded)

## Swapping the data source

Components depend on the abstract class `EmployeeService`, which has five methods: `getAll()`, `getById(id)`, `create(draft)`, `update(id, draft)` and `delete(id)`. To use another source (for example an HTTP one), write a class that extends `EmployeeService` and change the provider in `src/app/app.config.ts`:

```ts
{ provide: EmployeeService, useClass: MyHttpEmployeeService }
```

A backend must: answer a duplicate email with HTTP 409 (mapped to `DuplicateEmailError`), answer an unknown id with 404 (mapped to `null` from `getById` and `EmployeeNotFoundError` from `update`), and keep a unique constraint on email. `DELETE /employees/{id}` answers 204 on success and 404 for an unknown id (mapped to `EmployeeNotFoundError` from `delete`), and the server never reuses ids.

The Employees page loads the whole list through `getAll()` and filters, sorts and pages it in the browser, so a backend that can't return every employee at once also needs this page reworked to page at the server (design TKT-2, D1).

## Angular 15 security note

Angular 15 no longer receives security fixes. It is used here because the deployment environment is pinned to it, and this is a recorded, human-approved exception to the organisation's dependency rules. Keep these mitigations in place:

- no server-side rendering or hydration
- no `@angular/localize` (i18n)
- no `HttpClient` until a story adds a backend
- never use `[innerHTML]` or `bypassSecurityTrust*`
- never bind user-controlled content as HTML, SVG or MathML

The first story that adds a backend (`HttpClient`), SSR or i18n must revisit the Angular version.
