# Employee management app shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bootstrap an Angular 15 app with strict TypeScript, lazy-loaded routing, a Material layout shell (header, side navigation, router outlet), an `Employee` model with a swappable in-memory `EmployeeService`, and working lint, format and unit-test tooling.

**Architecture:** A standalone-only Angular 15.2 single-page app (`bootstrapApplication`, providers in `app.config.ts`, no NgModules). `AppComponent` is the shell; the Employees placeholder page and the not-found page are lazy-loaded with `loadComponent`. Data access goes through an abstract class `EmployeeService` used as the DI token, with `InMemoryEmployeeService` provided for it, so an HTTP implementation later replaces it with one provider line.

**Tech Stack:** Angular CLI 15.2.11, `@angular/*` 15.2.10, Angular Material/CDK 15.2.9, TypeScript ~4.9.5, zone.js ~0.13, rxjs ~7.8, Karma + Jasmine (headless Chrome), angular-eslint 15, Prettier, npm.

**Spec:** `docs/specs/TKT-1-employee-app-shell-design.md`

**Project Context:** `my-first-project` has no `CLAUDE.md`, no `.claude/` folder and no `docs/` guidance beyond the design, so nothing overrides the precedence ADR, then `frontend/angular` stack guide, then `design/` conventions. Where the Angular stack guide (written for Angular 22 and Tailwind) conflicts with Angular 15, the ADR and design D1–D4 already record the approved choice; this plan follows those: `*.component.ts` file names, Material instead of Tailwind, Observables instead of signals, Karma + Jasmine instead of Vitest, `.eslintrc.json` (ESLint 8) instead of `eslint.config.js`, `styles.scss` instead of `styles.css`, no `environments/` folder and no `core/api/` (no backend yet).

## Global Constraints

- Versions: Angular CLI `15.2.11`; `@angular/*` `15.2.10` (`~15.2.10`); `@angular/material` and `@angular/cdk` `15.2.9` (`~15.2.9`); TypeScript `~4.9.5`; zone.js `~0.13.0`; rxjs `~7.8.0`. Package manager npm; `package-lock.json` committed. `package.json` `engines.node` is `>=18.10.0` (Angular 15 CLI's own floor; verified on Node 22).
- Strict mode on: `"strict": true` in `tsconfig.json`; `angularCompilerOptions` has `strictInjectionParameters`, `strictInputAccessModifiers` and `strictTemplates` all `true`.
- Standalone components only, no NgModules, no `app.module.ts`. Every component sets `changeDetection: ChangeDetectionStrategy.OnPush`. Dependencies come from `inject()`, never constructor parameters. State is Observables + the `async` pipe: no signals, no zoneless, no Vitest (none exist or apply in Angular 15).
- Angular 15 template syntax only: `*ngIf`/`*ngFor`, no `@if`/`@for` blocks, no self-closing component tags (`<router-outlet></router-outlet>`), no `input()`/`signal()` APIs.
- File names keep Angular 15 CLI naming: `*.component.ts`, `*.component.html`, `*.component.scss`, `*.component.spec.ts`. Tests sit next to the code.
- Tests run with Karma + Jasmine in headless Chrome: `npm test` is exactly `ng test --watch=false --browsers=ChromeHeadless`. A local Chrome is required (set `CHROME_BIN` if it isn't on the path).
- Prettier: `printWidth` 100, `singleQuote` true, `angular` parser for `*.html`. `npx prettier --check .` must pass; `docs/` is in `.prettierignore` (the approved design and this plan are never reformatted).
- Security mitigations (Angular 15 exception, ADR/D1) that every task keeps: no SSR/hydration (`@angular/platform-server` not added), no `@angular/localize`, no `HttpClient`/`provideHttpClient`, never `[innerHTML]` or `bypassSecurityTrust*`, no user-controlled content bound into HTML/SVG/MathML.
- Nothing is loaded from other hosts: no Google Fonts, no Material Icons font, no CDN. System font stack; the menu icon is an inline SVG.
- Exact copy: header title `Employee Management`; side-nav link `Employees`; Employees page `<h1>Employees</h1>` and the line `Employee screens are coming in a later story.`; not-found page `<h1>Page not found</h1>`, the line `The page you're looking for doesn't exist.` and a link `Go to Employees` to `/employees`; menu button `aria-label="Open navigation"`; nav landmark `aria-label="Main"`; tab titles `Employees | Employee Management`, `Page not found | Employee Management`, fallback `Employee Management`.
- Test data is fictional: `example.com` emails only, no real people's details.
- All file paths are relative to the repo root (`my-first-project`). Never edit anything under `docs/specs/` or `docs/plans/`.

## Review Focus

Inputs and conditions the design implies but its listed tests don't exercise, most likely first:

1. An address with a trailing slash, query string or fragment (`/employees/`, `/nope?x=1#y`) — `/employees/` shows Employees; the unknown one shows Page not found. (Task 3)
2. A nested unknown address (`/employees/123`, `/foo/bar/baz`) — shows Page not found with the tab title `Page not found | Employee Management`, still inside the shell. (Task 3)
3. The window crossing the phone breakpoint in either direction — back to wide means no menu button, sidenav in `side` mode and open. (Task 4)
4. Using the menu on a phone more than once, and navigating on a wide screen — the menu button reopens a closed sidenav; picking a link closes it on phone only; on wide screens the sidenav stays open. (Task 4)
5. Two components asking for the employees, or one mutating what it got — each subscriber gets the full 8 employees, and the seed itself never changes. (Task 2)

## Repo map

| Order | Repo | Tasks | What changes |
|---|---|---|---|
| 1 | my-first-project | 1–5 | New Angular 15 app at the repo root: scaffold + tooling, employee model and in-memory service, routes/pages/title strategy, Material shell, README |

## New dependencies (registry-checked while planning)

All are new to the repo (it held only a README). Each exists on npmjs.com with a long history and an allowed license (OSS-16); versions below are the ones the plan pins or the scaffold's ranges resolve to — `package-lock.json` is authoritative, and the PR's `New dependencies` section is filled from `npm ls --depth=0`.

| Package | Version | License |
|---|---|---|
| `@angular/core`, `common`, `compiler`, `forms`, `platform-browser`, `platform-browser-dynamic`, `router`, `animations`, `compiler-cli` | 15.2.10 | MIT |
| `@angular/cli`, `@angular-devkit/build-angular` | 15.2.11 | MIT |
| `@angular/material`, `@angular/cdk` | 15.2.9 | MIT |
| `typescript` | ~4.9.5 | Apache-2.0 |
| `zone.js` | ~0.13.0 | MIT |
| `rxjs` | ~7.8.0 | Apache-2.0 |
| `tslib` | ^2.3.0 | 0BSD |
| `karma`, `karma-chrome-launcher`, `karma-jasmine`, `karma-jasmine-html-reporter`, `karma-coverage`, `jasmine-core`, `@types/jasmine` | scaffold ranges | MIT |
| `eslint` | ^8 | MIT |
| `@typescript-eslint/parser`, `@typescript-eslint/eslint-plugin` | ^5 | BSD-2-Clause, MIT |
| `@angular-eslint/schematics`, `builder`, `eslint-plugin`, `eslint-plugin-template`, `template-parser` | 15.2.1 | MIT |
| `prettier` | ^3 | MIT |

---

## Repo 1: my-first-project

### Task 1 [my-first-project]: Scaffold the Angular 15 project with lint, format and test tooling

**Files:**
- Create (from the CLI scaffold): `package.json`, `package-lock.json`, `angular.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.json`, `.editorconfig`, `.gitignore`, `src/main.ts`, `src/index.html`, `src/styles.scss`, `src/favicon.ico`, `src/assets/.gitkeep`, `src/app/app.component.ts`, `src/app/app.component.html`, `src/app/app.component.scss`, `src/app/app.component.spec.ts`, `src/app/app.config.ts`, `src/app/app.routes.ts`
- Create: `.eslintrc.json` (by `ng add`), `.prettierrc`, `.prettierignore`

**Interfaces:**
- Consumes: nothing.
- Produces: npm scripts `start` (`ng serve`), `build`, `test`, `lint`, `format:check`; `AppComponent` (`app-root`, standalone, OnPush, in `src/app/app.component.ts`); `appConfig: ApplicationConfig` exported from `src/app/app.config.ts` (providers: `provideRouter(routes)`); `routes: Routes` exported from `src/app/app.routes.ts` (empty array for now).

- [ ] **Step 1: Scaffold in a scratch folder outside the repo**

Run, in an empty temporary directory outside the repo: `npx -p @angular/cli@15.2.11 ng new employee-management --standalone --routing --style=scss --strict --skip-git --skip-install --package-manager=npm`
Expected: a folder `employee-management/` with `src/main.ts`, `angular.json`, `package.json` and no `app.module.ts`.

- [ ] **Step 2: Copy the scaffold into the repo root**

Copy everything from `employee-management/` into the repo root, except its `README.md` (keep the repo's own), `.git` (none) and `.vscode/` (not needed). Do not copy `node_modules`.
Expected: `git status` in the repo shows only new files plus no change to `README.md` or `docs/`.

- [ ] **Step 3: Pin versions and set `engines`, then install**

Edit `package.json`: `@angular/*` packages `~15.2.10`, `@angular/cli` and `@angular-devkit/build-angular` `~15.2.11`, `typescript` `~4.9.5`, `zone.js` `~0.13.0`, `rxjs` `~7.8.0`; add `"engines": { "node": ">=18.10.0" }`; scripts: `"test": "ng test --watch=false --browsers=ChromeHeadless"`, `"lint": "ng lint"`, `"format:check": "prettier --check ."` (keep the scaffold's `ng`, `start`, `build`, `watch`). Then `npm install`.
Run: `npm ls @angular/core @angular/cli typescript zone.js rxjs --depth=0`
Expected: `@angular/core@15.2.10`, `@angular/cli@15.2.11`, `typescript@4.9.5`, `zone.js@0.13.x`, `rxjs@7.8.x`, and a `package-lock.json` exists.

- [ ] **Step 4: Make the scaffold match the standalone end state**

Ensure: `src/main.ts` is `bootstrapApplication(AppComponent, appConfig)`; `src/app/app.config.ts` exports `appConfig: ApplicationConfig = { providers: [provideRouter(routes)] }`; `src/app/app.routes.ts` exports `export const routes: Routes = [];`; `AppComponent` is `standalone: true` with `changeDetection: ChangeDetectionStrategy.OnPush`, template `<router-outlet></router-outlet>`, imports `[RouterOutlet]`, empty `app.component.scss`. If the 15.2 scaffold generated these differently (inline providers in `main.ts`, no `app.config.ts`), reshape it to this. Replace the scaffold's generated `app.component.spec.ts` with one test, `it('creates the app', …)`, that creates `AppComponent` with `providers: [provideRouter([])]` and asserts it is truthy. Confirm `tsconfig.json` has `strict` and the three strict `angularCompilerOptions` set to `true` (set any that are missing).

- [ ] **Step 5: Add angular-eslint with the accessibility rules and the OnPush rule**

Run: `npx ng add @angular-eslint/schematics@15.2.1 --skip-confirmation` (adds eslint 8, `@typescript-eslint` 5 and the `lint` target in `angular.json`). Then edit `.eslintrc.json`: the `*.html` override `extends` both `plugin:@angular-eslint/template/recommended` and `plugin:@angular-eslint/template/accessibility`; the `*.ts` override `rules` also contains `"@angular-eslint/prefer-on-push-component-change-detection": "error"`. Make sure `package.json` `lint` is `ng lint`.
Run: `npm run lint`
Expected: `All files pass linting.`

- [ ] **Step 6: Prove the accessibility rules are active**

Temporarily add `<img src="x.png">` to `src/app/app.component.html`, run `npm run lint`.
Expected: FAIL with `@angular-eslint/template/alt-text`. Remove the `<img>` and re-run: `All files pass linting.`

- [ ] **Step 7: Add Prettier and format the project**

`npm install --save-dev prettier`. Create `.prettierrc`: `{ "printWidth": 100, "singleQuote": true, "overrides": [{ "files": "*.html", "options": { "parser": "angular" } }] }`. Create `.prettierignore` listing `dist/`, `.angular/`, `coverage/`, `package-lock.json` and `docs/`. Run `npx prettier --write .` once.
Run: `npm run format:check`
Expected: `All matched files use Prettier code style!`

- [ ] **Step 8: Verify test and build tooling, and the ignore file**

Run: `npm test` — Expected: `Executed 1 of 1 SUCCESS`. Run: `npm run build` — Expected: build completes without errors and writes `dist/`. Run `git status --short` — Expected: `node_modules/`, `dist/` and `.angular/` do not appear (the scaffold's `.gitignore` already covers them, plus `coverage/`; add `coverage/` if it is missing).

- [ ] **Step 9: Commit**

```bash
git add .
git commit -m "feat(app): scaffold Angular 15 standalone app with lint, format and test tooling"
```

---

### Task 2 [my-first-project]: Employee model, swappable EmployeeService and seed data

**Files:**
- Create: `src/app/core/employees/employee.model.ts`, `src/app/core/employees/employee.service.ts`, `src/app/core/employees/employee-seed.ts`, `src/app/core/employees/in-memory-employee.service.ts`
- Test: `src/app/core/employees/employee-seed.spec.ts`, `src/app/core/employees/in-memory-employee.service.spec.ts`
- Modify: `src/app/app.config.ts`

**Interfaces:**
- Consumes: `appConfig` from Task 1.
- Produces: `EmployeeStatus` and `Employee` types (exact shape below); `abstract class EmployeeService { abstract getAll(): Observable<Employee[]> }` (the DI token); `EMPLOYEE_SEED: readonly Employee[]`; `InMemoryEmployeeService`; `appConfig.providers` gains `{ provide: EmployeeService, useClass: InMemoryEmployeeService }`.

- [ ] **Step 1: Write the failing seed test** in `employee-seed.spec.ts`

```ts
describe('EMPLOYEE_SEED', () => {
  it('has 8 employees with unique ids', () => {
    expect(EMPLOYEE_SEED.length).toBe(8);
    expect(new Set(EMPLOYEE_SEED.map((e) => e.id)).size).toBe(8);
  });
  it('uses only example.com emails', () => {
    for (const e of EMPLOYEE_SEED) expect(e.email.endsWith('@example.com')).toBeTrue();
  });
  it('has valid YYYY-MM-DD hire dates', () => {
    for (const e of EMPLOYEE_SEED) {
      expect(e.hireDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(new Date(`${e.hireDate}T00:00:00Z`).toISOString().slice(0, 10)).toBe(e.hireDate);
    }
  });
  it('covers every status and the four departments', () => {
    expect(new Set(EMPLOYEE_SEED.map((e) => e.status))).toEqual(
      new Set(['active', 'on-leave', 'inactive']),
    );
    expect(new Set(EMPLOYEE_SEED.map((e) => e.department))).toEqual(
      new Set(['Engineering', 'Sales', 'Finance', 'People']),
    );
  });
});
```

- [ ] **Step 2: Write the failing service tests** in `in-memory-employee.service.spec.ts` (setup: `TestBed.configureTestingModule({ providers: appConfig.providers })`, `service = TestBed.inject(EmployeeService)`). Helper: `const emissions = (s: EmployeeService) => firstValueFrom(s.getAll().pipe(toArray()))`.

```ts
it('provides InMemoryEmployeeService for the EmployeeService token', () => {
  expect(service instanceof InMemoryEmployeeService).toBeTrue();
});
it('getAll emits exactly the seed list once, then completes', async () => {
  expect(await emissions(service)).toEqual([[...EMPLOYEE_SEED]]);
});
it('does not let a caller change the seed', async () => {
  const [first] = await emissions(service);
  first.push({ ...first[0], id: 99 });
  first[0].firstName = 'Changed';
  expect(await emissions(service)).toEqual([[...EMPLOYEE_SEED]]);
});
it('gives every subscriber the full list', async () => {
  const [a, b] = await Promise.all([emissions(service), emissions(service)]);
  expect(a[0].length).toBe(8);
  expect(b[0].length).toBe(8);
});
```

- [ ] **Step 3: Run to verify they fail**

Run: `npm test -- --include=src/app/core/employees/**/*.spec.ts`
Expected: FAIL — compile errors `Cannot find module './employee-seed'` / `'./in-memory-employee.service'`.

- [ ] **Step 4: Implement the model and contract**

`employee.model.ts` exactly:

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

`employee.service.ts`: `export abstract class EmployeeService { abstract getAll(): Observable<Employee[]>; }` (emits all employees once, then completes).

- [ ] **Step 5: Implement the seed** in `employee-seed.ts`: `export const EMPLOYEE_SEED: readonly Employee[]` with exactly these rows, email `firstname.lastname@example.com` in lowercase:

| id | firstName | lastName | department | jobTitle | hireDate | status |
|---|---|---|---|---|---|---|
| 1 | Maya | Patel | Engineering | Software Engineer | 2019-03-11 | active |
| 2 | Liam | Chen | Engineering | Engineering Manager | 2017-08-21 | active |
| 3 | Sofia | Rossi | Engineering | QA Engineer | 2022-01-17 | on-leave |
| 4 | Noah | Williams | Sales | Account Executive | 2021-06-07 | active |
| 5 | Aisha | Khan | Sales | Sales Operations Analyst | 2023-02-13 | active |
| 6 | Ethan | Brown | Finance | Financial Analyst | 2018-11-05 | inactive |
| 7 | Olivia | Garcia | People | HR Business Partner | 2020-09-14 | active |
| 8 | Lucas | Martin | People | Recruiter | 2024-04-01 | on-leave |

- [ ] **Step 6: Implement `InMemoryEmployeeService`** (`@Injectable()`, `extends EmployeeService`) in `in-memory-employee.service.ts`: `getAll(): Observable<Employee[]>` returns `defer(() => of(EMPLOYEE_SEED.map((e) => ({ ...e }))))`, so each subscription gets a fresh array of copied objects and the seed can't be mutated.

- [ ] **Step 7: Provide it in `app.config.ts`**: add `{ provide: EmployeeService, useClass: InMemoryEmployeeService }` to `appConfig.providers`.

- [ ] **Step 8: Run to verify they pass**

Run: `npm test -- --include=src/app/core/employees/**/*.spec.ts` — Expected: PASS (8 specs). Then `npm run lint` and `npm run format:check` — Expected: both clean.

- [ ] **Step 9: Commit**

```bash
git add src/app/core/employees src/app/app.config.ts
git commit -m "feat(employees): add Employee model, EmployeeService contract and in-memory seed"
```

---

### Task 3 [my-first-project]: Routes, placeholder and not-found pages, page titles

**Files:**
- Create: `src/app/employees/employees-page.component.ts`, `src/app/employees/employees-page.component.html`, `src/app/not-found/not-found-page.component.ts`, `src/app/not-found/not-found-page.component.html`, `src/app/core/page-title.strategy.ts`
- Test: `src/app/employees/employees-page.component.spec.ts`, `src/app/not-found/not-found-page.component.spec.ts`, `src/app/core/page-title.strategy.spec.ts`, `src/app/app.routes.spec.ts`
- Modify: `src/app/app.routes.ts`, `src/app/app.config.ts`

**Interfaces:**
- Consumes: `appConfig` and `routes` from Task 1; `EmployeeService` provider from Task 2 (untouched here).
- Produces: `EmployeesPageComponent`, `NotFoundPageComponent` (standalone, OnPush, named exports); `PageTitleStrategy extends TitleStrategy`; `routes` as `''` redirect, `employees`, `**`; `appConfig.providers` gains `{ provide: TitleStrategy, useClass: PageTitleStrategy }`.

- [ ] **Step 1: Write the failing page tests.** `employees-page.component.spec.ts`: creates `EmployeesPageComponent`, asserts `h1` text is `Employees` and the host text contains `Employee screens are coming in a later story.`. `not-found-page.component.spec.ts` (with `providers: [provideRouter([])]`): asserts `h1` is `Page not found`, the text contains `The page you're looking for doesn't exist.`, and `a` has text `Go to Employees` and `getAttribute('href')` `/employees`.

- [ ] **Step 2: Write the failing title test** in `page-title.strategy.spec.ts`: `TestBed` with `provideRouter([{ path: 'a', title: 'Employees', component: DummyComponent }, { path: 'b', component: DummyComponent }])` and `{ provide: TitleStrategy, useClass: PageTitleStrategy }` (`DummyComponent` is a standalone empty component declared in the spec); navigate with `RouterTestingHarness.create()` then `harness.navigateByUrl('/a')`.

```ts
it('formats a titled route as "<title> | Employee Management"', async () => {
  await harness.navigateByUrl('/a');
  expect(TestBed.inject(Title).getTitle()).toBe('Employees | Employee Management');
});
it('falls back to "Employee Management" when a route has no title', async () => {
  await harness.navigateByUrl('/b');
  expect(TestBed.inject(Title).getTitle()).toBe('Employee Management');
});
```

- [ ] **Step 3: Write the failing routes tests** in `app.routes.spec.ts` (setup: `TestBed.configureTestingModule({ providers: appConfig.providers })`, `harness = await RouterTestingHarness.create()`, helper `const heading = () => harness.routeNativeElement?.querySelector('h1')?.textContent`).

```ts
it('redirects "" to /employees and shows the Employees page', async () => {
  await harness.navigateByUrl('/');
  expect(TestBed.inject(Router).url).toBe('/employees');
  expect(heading()).toBe('Employees');
});
it('shows Page not found with a link back for an unknown path', async () => {
  await harness.navigateByUrl('/does-not-exist');
  expect(heading()).toBe('Page not found');
  const link = harness.routeNativeElement?.querySelector('a');
  expect(link?.getAttribute('href')).toBe('/employees');
});
it('treats /employees/ (trailing slash) as the Employees page', async () => {
  await harness.navigateByUrl('/employees/');
  expect(heading()).toBe('Employees');
});
it('shows Page not found for nested unknown paths, with a query string and fragment', async () => {
  for (const url of ['/employees/123', '/foo/bar/baz', '/nope?x=1#y']) {
    await harness.navigateByUrl(url);
    expect(heading()).toBe('Page not found');
  }
  expect(TestBed.inject(Title).getTitle()).toBe('Page not found | Employee Management');
});
it('the "Go to Employees" link opens the Employees page', async () => {
  await harness.navigateByUrl('/nope');
  harness.routeNativeElement?.querySelector('a')?.click();
  await harness.fixture.whenStable();
  expect(TestBed.inject(Router).url).toBe('/employees');
});
```

- [ ] **Step 4: Run to verify they fail**

Run: `npm test -- --include=src/app/employees/**/*.spec.ts --include=src/app/not-found/**/*.spec.ts --include=src/app/core/page-title.strategy.spec.ts --include=src/app/app.routes.spec.ts`
Expected: FAIL — `Cannot find module` for the new files.

- [ ] **Step 5: Implement the pages.** `EmployeesPageComponent` (selector `app-employees-page`, templateUrl, OnPush, no service use): `<h1>Employees</h1>` and a `<p>` with `Employee screens are coming in a later story.` `NotFoundPageComponent` (selector `app-not-found-page`, imports `[RouterLink]`): `<h1>Page not found</h1>`, `<p>The page you're looking for doesn't exist.</p>`, `<a routerLink="/employees">Go to Employees</a>`.

- [ ] **Step 6: Implement `PageTitleStrategy`** in `page-title.strategy.ts`: `@Injectable({ providedIn: 'root' }) export class PageTitleStrategy extends TitleStrategy` with `override updateTitle(snapshot: RouterStateSnapshot): void`; take `this.buildTitle(snapshot)` and `inject(Title)`; set `` `${pageTitle} | Employee Management` `` or, when there is none, `Employee Management`. Keep `'Employee Management'` in one named constant.

- [ ] **Step 7: Implement the routes** in `app.routes.ts`: `''` → `{ path: '', pathMatch: 'full', redirectTo: 'employees' }`; `employees` → `{ path: 'employees', title: 'Employees', loadComponent: () => import('./employees/employees-page.component').then((m) => m.EmployeesPageComponent) }`; `**` → `{ path: '**', title: 'Page not found', loadComponent: () => import('./not-found/not-found-page.component').then((m) => m.NotFoundPageComponent) }`. Add `{ provide: TitleStrategy, useClass: PageTitleStrategy }` to `appConfig.providers`.

- [ ] **Step 8: Run to verify they pass**

Run: `npm test` — Expected: all specs pass (Task 1–3 specs). Run `npm run lint`, `npm run format:check`, `npm run build` — Expected: clean; the build output lists separate lazy chunks for the Employees and not-found pages.

- [ ] **Step 9: Commit**

```bash
git add src/app
git commit -m "feat(routing): add lazy Employees placeholder and not-found pages with page titles"
```

---

### Task 4 [my-first-project]: Material layout shell with responsive side navigation

**Files:**
- Modify: `package.json`, `package-lock.json`, `angular.json` (styles), `src/styles.scss`, `src/index.html`, `src/app/app.config.ts`, `src/app/app.component.ts`, `src/app/app.component.html`, `src/app/app.component.scss`, `src/app/app.component.spec.ts`
- Test: `src/app/app.component.spec.ts`

**Interfaces:**
- Consumes: `routes`/`appConfig` from Tasks 1–3; `EmployeesPageComponent` route at `/employees`.
- Produces: the final `AppComponent` (shell); `appConfig.providers` gains `provideAnimations()`.

- [ ] **Step 1: Install Material and CDK at the pinned version**

Run: `npm install @angular/material@~15.2.9 @angular/cdk@~15.2.9` (not `ng add`, which injects Google Font links). Add `@angular/material/prebuilt-themes/indigo-pink.css` as the first entry of the `styles` array in `angular.json`'s `build` and `test` options. In `src/styles.scss` set `html, body { height: 100%; margin: 0; font-family: system-ui, -apple-system, 'Segoe UI', Arial, sans-serif; }`. In `src/index.html` set `<title>Employee Management</title>` and ensure there is no `<link>` to any other host.
Run: `npm ls @angular/material @angular/cdk --depth=0` — Expected: both `15.2.9`.

- [ ] **Step 2: Write the failing shell tests** in `app.component.spec.ts`. Setup: `handset = new BehaviorSubject<BreakpointState>({ matches: false, breakpoints: {} })`; `TestBed` with `providers: [provideRouter(routes), provideNoopAnimations(), { provide: BreakpointObserver, useValue: { observe: () => handset.asObservable() } }]` and `imports: [AppComponent]`; helper `setHandset(matches: boolean)` emits and calls `fixture.detectChanges()`; helpers query `By.directive(MatSidenav)` and `button[aria-label="Open navigation"]`.

```ts
it('renders the title, a labelled nav with the Employees link, and a router outlet', () => {
  expect(el.querySelector('mat-toolbar')?.textContent).toContain('Employee Management');
  const link = el.querySelector('nav[aria-label="Main"] a[href="/employees"]');
  expect(link?.textContent?.trim()).toBe('Employees');
  expect(el.querySelector('main router-outlet')).not.toBeNull();
});
it('marks the active link with aria-current="page"', async () => {
  await TestBed.inject(Router).navigateByUrl('/employees');
  fixture.detectChanges();
  expect(el.querySelector('nav a[href="/employees"]')?.getAttribute('aria-current')).toBe('page');
});
it('on wide screens has no menu button and an open side-mode sidenav', () => {
  expect(menuButton()).toBeNull();
  expect(sidenav().mode).toBe('side');
  expect(sidenav().opened).toBeTrue();
});
it('on handset shows the menu button and a closed over-mode sidenav', () => {
  setHandset(true);
  expect(menuButton()).not.toBeNull();
  expect(sidenav().mode).toBe('over');
  expect(sidenav().opened).toBeFalse();
});
it('the menu button opens the sidenav, picking a link closes it, and it can be reopened', async () => {
  setHandset(true);
  menuButton()!.click(); fixture.detectChanges();
  expect(sidenav().opened).toBeTrue();
  el.querySelector<HTMLElement>('nav a')!.click(); await fixture.whenStable(); fixture.detectChanges();
  expect(sidenav().opened).toBeFalse();
  menuButton()!.click(); fixture.detectChanges();
  expect(sidenav().opened).toBeTrue();
});
it('returning to a wide screen removes the menu button and reopens the sidenav in side mode', () => {
  setHandset(true);
  setHandset(false);
  expect(menuButton()).toBeNull();
  expect(sidenav().mode).toBe('side');
  expect(sidenav().opened).toBeTrue();
});
it('on wide screens picking a link keeps the sidenav open', async () => {
  el.querySelector<HTMLElement>('nav a')!.click(); await fixture.whenStable(); fixture.detectChanges();
  expect(sidenav().opened).toBeTrue();
});
```

- [ ] **Step 3: Run to verify they fail**

Run: `npm test -- --include=src/app/app.component.spec.ts`
Expected: FAIL — the shell has no toolbar, nav or sidenav yet.

- [ ] **Step 4: Implement `AppComponent`.** Standalone, OnPush, `imports: [NgIf, AsyncPipe, RouterOutlet, RouterLink, RouterLinkActive, MatToolbarModule, MatSidenavModule, MatListModule, MatButtonModule]`. Component class: `readonly isHandset$: Observable<boolean> = inject(BreakpointObserver).observe(Breakpoints.Handset).pipe(map((state) => state.matches));` and nothing else.

Template approach (decides the open-state logic): wrap the shell in `<ng-container *ngIf="{ handset: isHandset$ | async } as view">`; `mat-toolbar color="primary"` holds, only when `view.handset`, a `mat-icon-button` with `aria-label="Open navigation"` containing an inline `<svg aria-hidden="true" …>` menu icon whose click is `drawer.toggle()`, followed by `<span>Employee Management</span>`; `<mat-sidenav-container>` contains `<mat-sidenav #drawer [mode]="view.handset ? 'over' : 'side'" [opened]="view.handset === false">` with `<nav aria-label="Main"><mat-nav-list><a mat-list-item routerLink="/employees" routerLinkActive="active-link" ariaCurrentWhenActive="page" (click)="view.handset && drawer.close()">Employees</a></mat-nav-list></nav>`, then `<mat-sidenav-content><main><router-outlet></router-outlet></main></mat-sidenav-content>`. Style in `app.component.scss`: container fills the viewport below the toolbar, sidenav width about `220px`, `.active-link` background highlight, `main` padding `16px`.

- [ ] **Step 5: Provide animations.** Add `provideAnimations()` (from `@angular/platform-browser/animations`) to `appConfig.providers`.

- [ ] **Step 6: Run to verify they pass**

Run: `npm test` — Expected: all specs pass. Run `npm run lint`, `npm run format:check`, `npm run build` — Expected: clean; the lint accessibility rules accept the template.

- [ ] **Step 7: Check nothing is loaded from other hosts**

Run: `git grep -nE "googleapis|gstatic|cdn\.|innerHTML|bypassSecurityTrust|HttpClient" -- src angular.json package.json`
Expected: no output.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json angular.json src
git commit -m "feat(layout): add Material shell with responsive side navigation"
```

---

### Task 5 [my-first-project]: README and final verification

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: the npm scripts from Task 1 and the finished app from Tasks 1–4.
- Produces: nothing code depends on; the README and the verification evidence for the PR.

- [ ] **Step 1: Write the README** in `README.md`, keeping the existing title and tagline, with these sections: what the app is (Angular 15 employee management shell); prerequisites (Node `>=18.10`, npm, a local Chrome for tests); setup `npm install`; run `npm start` then open `http://localhost:4200` (lands on Employees); test `npm test`; lint `npm run lint`; format `npm run format:check`; build `npm run build`; a short layout of `src/app/` (shell, `core/employees`, `employees`, `not-found`); how to swap the data source (provide a different class for `EmployeeService` in `src/app/app.config.ts`); and an **Angular 15 security note** stating that Angular 15 no longer gets security fixes, listing the mitigations from Global Constraints (no SSR/hydration, no i18n, no HttpClient, no `[innerHTML]`/`bypassSecurityTrust*`, no user content as HTML/SVG/MathML) and that the first story adding a backend must revisit the Angular version.

- [ ] **Step 2: Run every gate**

Run: `npm run lint && npm test && npm run build && npm run format:check`
Expected: lint `All files pass linting.`; every spec passes; build succeeds; `All matched files use Prettier code style!`.

- [ ] **Step 3: Verify AC1 by hand**

Run `npm start`, open `http://localhost:4200` with the browser console open.
Expected: the app lands on `/employees` with the header, the side navigation (Employees highlighted) and the placeholder page; `/foo` shows Page not found inside the shell; no console errors. Narrow the window to phone width: the menu button appears and the sidenav opens as an overlay.

- [ ] **Step 4: Record the audit for the PR.** Run `npm audit` and `npm audit --omit=dev`; keep the output for the PR description's audit section (do not commit it).

- [ ] **Step 5: Commit**

```bash
git add README.md
git commit -m "docs(readme): add setup, run, test, lint and Angular 15 security notes"
```

---

## Self-review notes

- **Spec coverage:** shell/header/nav/outlet (Task 4); redirect to Employees, not-found, lazy routes, titles (Task 3); employee model, abstract service, in-memory service, seed, provider (Task 2); strict TS, standalone, tooling, Prettier, lint, `engines` (Task 1); no third-party font/icon host and security mitigations (Task 4 step 7, Task 5 README); AC1 manual (Task 5), AC2 (every task's gates), AC3 (Task 2), AC4 (Task 3). D9 `index.html` title and fonts: Task 4 step 1.
- **Type consistency:** `EmployeeService`, `InMemoryEmployeeService`, `EMPLOYEE_SEED`, `PageTitleStrategy`, `appConfig`, `routes`, `isHandset$` carry the same names everywhere.
