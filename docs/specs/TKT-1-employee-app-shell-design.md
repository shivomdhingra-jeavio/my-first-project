# TKT-1 — Employee management app shell — design

## Summary for product

**What the customer can do**
- Open the employee management app in a browser and land straight on the Employees page.
- Move around the app with a side navigation menu (for now it has one entry: Employees).
- On a phone-sized screen, open the menu with a menu button in the header and close it by picking a page.

**What they'll see**
- A header bar reading "Employee Management" on every page.
- A side menu with "Employees", highlighted when that page is open.
- An Employees page that, for now, says employee screens are coming in a later story — no employee list yet.
- A "Page not found" page, with a short explanation and a "Go to Employees" link, whenever they open an address that doesn't exist.
- Browser tab titles such as "Employees | Employee Management" and "Page not found | Employee Management".

**Rules and limits**
- The app shows only made-up sample employees (8 people across Engineering, Sales, Finance and People); nothing is saved and there is no real data source yet.
- Each employee has a name, email, department, job title, hire date and a status of active, on leave or inactive.
- No sign-in.
- The app loads nothing from outside websites (no external fonts or icons).

**Not included**
- Any screen that lists, shows, adds or edits employees (separate stories).
- Sign-in and a real backend.

**Decisions that affect the product**
- The app is built on an older version of its framework because the place it will run requires that version; this version no longer gets security fixes, so later features that talk to a server will need to revisit it.
- The look and feel follows Google's Material design style rather than a hand-made one.
- The Employees page is a placeholder until the employee screens are built.

## Context

The repo `my-first-project` holds only a README. TKT-1 creates the frontend foundation that later employee stories build on: an Angular 15 app with strict TypeScript, lazy-loaded routing, a layout shell (header, side navigation, router outlet), an `Employee` model and an in-memory `EmployeeService` with seed data, and working lint and unit-test tooling. The ticket requires that the in-memory service can be replaced by an HTTP implementation without changing components.

Two constraints pull against the org's conventions and were settled with the developer:

- **Angular 15.x is required** (the deployment environment is pinned to it). Angular 15 is out of support; its last release, 15.2.10 (October 2023), has 4 high and 6 moderate known advisories in `npm audit` (template/SVG XSS, XSRF token leakage in the HTTP client, SSR/hydration cache issues, formatting DoS), none fixed in 15.x. The org dependency rules OSS-02, OSS-04 and OSS-06 would reject it; this design records a human-approved exception with mitigations (Decisions D1, Error handling).
- **The org Angular stack guide (`frontend/angular`) is written for Angular 22 and Tailwind 4.** Rules that need Angular 16+ are dropped, and the styling rule is overridden by Angular Material, which the ticket assumed (D2, D3).

## Repos

| Order | Repo | What changes | Stack |
|---|---|---|---|
| 1 | my-first-project | New Angular 15 app at the repo root: shell, routing, employee model and in-memory service, lint/test/format tooling, README. Carries this design and the plan. | `. → Angular` |

## Decisions made during design

| # | Decision | Why | Alternatives considered |
|---|---|---|---|
| D1 | Angular 15.2: CLI 15.2.11, `@angular/*` 15.2.10, `@angular/material`/`@angular/cdk` 15.2.9, TypeScript `~4.9.5`, zone.js `~0.13`, rxjs `~7.8`. Recorded as a security exception to OSS-02/OSS-04/OSS-06 with the mitigations listed under Error handling. | The deployment environment is pinned to Angular 15 (developer's answer). | Angular 22.3.4 (current, no known advisories, matches the org guide) — declined because of the pinned environment. |
| D2 | Angular Material 15 for styling and UI components; one prebuilt theme. Overrides org guide rule ANG-14 (Tailwind). | Ticket assumption; gives accessible toolbar, sidenav and nav list; reused by later tables and forms. | Tailwind CSS 3 (Tailwind 4 doesn't plug into Angular 15's build) — hand-built layout and accessibility. |
| D3 | Org Angular guide adapted to 15. Kept: standalone only (ANG-02), `ChangeDetectionStrategy.OnPush` everywhere (ANG-02), plain logic outside components (ANG-04), `inject()` (ANG-08), accessibility (ANG-09), no `[innerHTML]`/`bypassSecurityTrust*` (ANG-10), npm + committed lock file + angular-eslint `lint` script (ANG-11), Prettier settings (ANG-12), no secrets (ANG-15). Dropped (not in Angular 15): zoneless (ANG-02 part), signals (ANG-03 — Observables + `async` pipe), Vitest builder (ANG-13 — Karma + Jasmine, headless Chrome). Replaced: ANG-01 versions by D1. ANG-05/06 (API client, interceptor) don't apply yet — no backend. | Follow the org guide wherever Angular 15 allows it. | — |
| D4 | File names keep Angular 15 CLI naming (`*.component.ts`). | Matches what the Angular 15 CLI generates; the guide's suffix-less names are Angular 17+ CLI output. | Suffix-less names (fights the CLI's generators). |
| D5 | Data access through an abstract class `EmployeeService` used as the DI token; `InMemoryEmployeeService` is provided for it in `app.config.ts`. Only `getAll()` for now. | Swapping to HTTP is one provider line; Observables from day one; no extra dependency; keeps HttpClient (and its advisories) out of the app. | `InjectionToken` + interface (same behaviour, more ceremony); `angular-in-memory-web-api` + HttpClient (extra dependency, brings HttpClient in now, removed later). |
| D6 | Employee `status` is `'active' \| 'on-leave' \| 'inactive'`; `hireDate` is an ISO date string `YYYY-MM-DD`; `id` is a number. | Narrow types; a string date is what a future API would send. | `Date` objects (don't survive JSON unchanged). |
| D7 | `/` redirects to `/employees`; Employees and not-found pages are lazy-loaded standalone components; the Employees page is a placeholder with no data. | Ticket ACs 1 and 4; employee screens are separate stories. | Showing the seeded list (would pre-empt the employee screen stories). |
| D8 | Narrow screens (CDK `Breakpoints.Handset`): sidenav in `over` mode behind a header menu button, closed after navigation; wider screens: sidenav `side` mode, always open. | Usable on phones without extra stories. | Fixed sidenav on every size. |
| D9 | No third-party font or icon CDN: system font stack, inline SVG menu icon. | Nothing loaded from other hosts (keeps a future strict CSP simple). | Google Fonts Roboto + Material Icons font (what `ng add @angular/material` adds by default). |
| D10 | Page titles via a custom `TitleStrategy`: `"<route title> \| Employee Management"`. | Clear browser tabs; one place to format titles. | Setting titles in each component. |

## Architecture

A single-page Angular 15 application, bootstrapped standalone:

- `main.ts` calls `bootstrapApplication(AppComponent, appConfig)`. There is no `AppModule`; the `ng new`-generated module is removed.
- `app.config.ts` (`ApplicationConfig`) provides: `provideRouter(routes)`, `provideAnimations()` (Material), `{ provide: TitleStrategy, useClass: PageTitleStrategy }`, and `{ provide: EmployeeService, useClass: InMemoryEmployeeService }`.
- `AppComponent` is the shell: Material toolbar + sidenav container + `<router-outlet>`. Feature pages are lazy-loaded with `loadComponent`.
- Strict mode from `ng new` stays on: `strict: true`, `strictTemplates`, `strictInjectionParameters`, `strictInputAccessModifiers`.

Layout at the repo root:

```
my-first-project/
├── src/
│   ├── main.ts · index.html · styles.scss
│   └── app/
│       ├── app.component.ts · .html · .scss · .spec.ts     shell
│       ├── app.config.ts · app.routes.ts · app.routes.spec.ts
│       ├── core/
│       │   ├── page-title.strategy.ts · .spec.ts
│       │   └── employees/
│       │       ├── employee.model.ts
│       │       ├── employee.service.ts                   abstract contract
│       │       ├── in-memory-employee.service.ts · .spec.ts
│       │       └── employee-seed.ts · .spec.ts
│       ├── employees/
│       │   └── employees-page.component.ts · .html · .spec.ts
│       └── not-found/
│           └── not-found-page.component.ts · .html · .spec.ts
├── angular.json · tsconfig*.json
├── .eslintrc.json · .prettierrc · .prettierignore
├── package.json · package-lock.json
└── README.md
```

## Components

- **`AppComponent`** (shell, OnPush) — `mat-toolbar` with the title "Employee Management" and, on handset only, an icon button (`aria-label="Open navigation"`, inline SVG menu icon) that toggles the sidenav. `mat-sidenav-container` with a `mat-sidenav` holding `<nav aria-label="Main">` and a `mat-nav-list` with one `routerLink="/employees"` item, `routerLinkActive` highlighting and `aria-current="page"` on the active link. Main content: `<main>` with `<router-outlet>`. Handset state comes from `inject(BreakpointObserver).observe(Breakpoints.Handset)` mapped to a boolean Observable and read with the `async` pipe; on handset the sidenav mode is `over` and it closes after a navigation, otherwise `side` and opened.
- **`EmployeesPageComponent`** (lazy, OnPush) — `<h1>Employees</h1>` and the line "Employee screens are coming in a later story." No service use.
- **`NotFoundPageComponent`** (lazy, OnPush) — `<h1>Page not found</h1>`, "The page you're looking for doesn't exist.", and a `routerLink="/employees"` link "Go to Employees".
- **`PageTitleStrategy`** (extends `TitleStrategy`) — builds the route's `title` into `"<title> | Employee Management"` with `Title.setTitle`; falls back to "Employee Management" when a route has no title.
- **`Employee` model** — `employee.model.ts`:
  ```ts
  export type EmployeeStatus = 'active' | 'on-leave' | 'inactive';
  export interface Employee {
    id: number;
    firstName: string;
    lastName: string;
    email: string;
    department: string;
    jobTitle: string;
    hireDate: string; // ISO date, YYYY-MM-DD
    status: EmployeeStatus;
  }
  ```
- **`EmployeeService`** (abstract class, the DI token) — `abstract getAll(): Observable<Employee[]>`.
- **`InMemoryEmployeeService`** (`@Injectable()`, extends `EmployeeService`) — `getAll()` returns `of(EMPLOYEE_SEED)` as a read-only copy, so callers can't mutate the seed.
- **`EMPLOYEE_SEED`** (`employee-seed.ts`) — 8 fictional employees, departments Engineering, Sales, Finance and People, every status present, emails `firstname.lastname@example.com`, plausible hire dates. No real people's data.

## Interfaces

No interfaces between repos — `my-first-project` is the only touched repo. The one internal contract other stories will rely on:

| Contract | Provided by | Used by | Shape |
|---|---|---|---|
| `EmployeeService` (DI token) | `InMemoryEmployeeService`, via `app.config.ts` | Future employee screens (none in this ticket) | `getAll(): Observable<Employee[]>` — emits all employees once, then completes; `Employee` as defined in Components. |

A later HTTP implementation must keep this shape; adding methods is up to the stories that need them.

## Data flow

1. The browser loads the app; `bootstrapApplication` builds the shell with the providers from `app.config.ts`.
2. The router resolves the URL: `''` → redirect to `employees` (`pathMatch: 'full'`); `employees` → lazy `EmployeesPageComponent` (title "Employees"); `**` → lazy `NotFoundPageComponent` (title "Page not found").
3. `PageTitleStrategy` sets the browser tab title after each navigation.
4. The shell's handset Observable switches the sidenav mode as the window size changes.
5. Any component that injects `EmployeeService` receives `InMemoryEmployeeService`; `getAll()` emits the seed list synchronously and completes. (No component does so in this ticket.)

## Error handling

- **Unknown addresses** are the only user-facing error: the `**` route shows the not-found page inside the shell (AC4).
- No backend, so no HTTP errors, retries or loading states yet; ANG-05/06/07 apply when a backend story adds them.
- Angular's default `ErrorHandler` stays (logs to the console); AC1 requires the running shell to produce no console errors.
- **Security exception (D1) — mitigations every story must keep until the version is revisited:**
  - no server-side rendering or hydration (`@angular/platform-server`/SSR not added);
  - no i18n / `@angular/localize`;
  - no `HttpClient` (`provideHttpClient` not added) — the first story that needs a backend must revisit the Angular version first;
  - no user-controlled content bound into HTML, SVG or MathML attributes, never `[innerHTML]`, `bypassSecurityTrust*` or dynamic component namespaces;
  - the PR lists the `npm audit` result (runtime and dev dependencies) so the reviewer sees what is accepted.
- Dependencies otherwise follow the OSS rules: official npm registry only, lock file committed, allowed licenses (Angular, Material, rxjs, zone.js, tslib, angular-eslint, Prettier are MIT/Apache-2.0/0BSD).

## Testing

Unit tests run with Karma + Jasmine in headless Chrome (`npm test` → `ng test --watch=false --browsers=ChromeHeadless`). No test calls anything outside the browser.

- **Seed data** (`employee-seed.spec.ts`): 8 entries, unique ids, every email ends in `@example.com`, every `hireDate` is a valid `YYYY-MM-DD` date, every status is one of the three values and each appears at least once.
- **AC3** (`in-memory-employee.service.spec.ts`): with `appConfig`'s providers, `TestBed.inject(EmployeeService)` is an `InMemoryEmployeeService`; `getAll()` emits exactly the seed list and completes; changing the emitted array doesn't change the next emission.
- **AC4 and default route** (`app.routes.spec.ts`, `RouterTestingHarness`): navigating to `''` lands on `/employees` and renders the Employees heading; navigating to `/does-not-exist` renders "Page not found" with a link to `/employees`.
- **Shell** (`app.component.spec.ts`): renders the "Employee Management" title, a `nav` with the Employees link, and a router outlet; with the breakpoint observer stubbed to handset, the menu button is shown and the sidenav is in `over` mode; on wide screens no menu button.
- **Titles** (`page-title.strategy.spec.ts`): a route titled "Employees" sets "Employees | Employee Management"; an untitled route sets "Employee Management".
- **Pages**: Employees and not-found components render their heading and text.
- **AC2**: `npm run lint` (angular-eslint incl. template accessibility rules) and `npm test` pass; `npm run build` and `npx prettier --check .` also pass before the PR.
- **AC1** (manual, listed in the PR's "How to test"): `npm install` then `npm start` (`ng serve`); the shell renders with the navigation and the Employees page at `/`, with no console errors.

## Out of scope

- Employee list, detail, create and edit screens (separate stories); any other `EmployeeService` methods.
- Authentication and a real backend, HttpClient, API client and interceptor (org guide ANG-05/06).
- Upgrading Angular beyond 15 (the pinned environment decides; revisit when a backend story arrives).
- SSR, i18n, environments files, CI pipeline configuration.
