# my-first-project

My first project (Agentic SDLC)

## Employee Management app shell

An Angular 15 single-page app that provides the shell for employee management: a header, a side navigation (Employees), a router outlet, an Employees page listing every employee in a searchable, filterable, sortable, paged table, a "Page not found" page, and a swappable employee data service backed by 8 made-up sample employees. Nothing is saved and nothing is loaded from other websites.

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

## Layout of `src/app/`

- `app.component.*`, `app.config.ts`, `app.routes.ts`: the shell (toolbar, side navigation, router outlet), providers and routes
- `core/employees/`: the `Employee` model, the abstract `EmployeeService`, the in-memory implementation and its seed data
- `core/page-title.strategy.ts`: tab titles (`<page> | Employee Management`)
- `employees/`: the Employees page (lazy-loaded) and `employee-list-rules.ts`, its plain matching, sorting and label rules
- `not-found/`: the "Page not found" page (lazy-loaded)

## Swapping the data source

Components depend on the abstract class `EmployeeService`. To use another source (for example an HTTP one), write a class that extends `EmployeeService` and change the provider in `src/app/app.config.ts`:

```ts
{ provide: EmployeeService, useClass: MyHttpEmployeeService }
```

The Employees page loads the whole list through `getAll()` and filters, sorts and pages it in the browser, so a backend that can't return every employee at once also needs this page reworked to page at the server (design TKT-2, D1).

## Angular 15 security note

Angular 15 no longer receives security fixes. It is used here because the deployment environment is pinned to it, and this is a recorded, human-approved exception to the organisation's dependency rules. Keep these mitigations in place:

- no server-side rendering or hydration
- no `@angular/localize` (i18n)
- no `HttpClient` until a story adds a backend
- never use `[innerHTML]` or `bypassSecurityTrust*`
- never bind user-controlled content as HTML, SVG or MathML

The first story that adds a backend (`HttpClient`), SSR or i18n must revisit the Angular version.
