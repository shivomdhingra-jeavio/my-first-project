/* eslint-disable @typescript-eslint/no-non-null-assertion -- test helpers assert elements exist */
import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Observable, of, throwError } from 'rxjs';
import { EMPLOYEE_SEED } from '../core/employees/employee-seed';
import { Employee } from '../core/employees/employee.model';
import { EmployeeService } from '../core/employees/employee.service';
import { SEARCH_DEBOUNCE_MS } from './employee-list-rules';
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
  const unused = () => throwError(() => new Error('not used'));
  const service: EmployeeService = {
    getAll: () => employees$,
    getById: unused,
    create: unused,
    update: unused,
    delete: unused,
  };
  TestBed.configureTestingModule({
    imports: [EmployeesPageComponent],
    providers: [
      provideNoopAnimations(),
      provideRouter([]),
      { provide: EmployeeService, useValue: service },
    ],
  });
  const fixture = TestBed.createComponent(EmployeesPageComponent);
  settle(fixture);
  return { fixture, el: fixture.nativeElement as HTMLElement };
}
const names = (el: HTMLElement) =>
  Array.from(el.querySelectorAll('tr.mat-mdc-row td.mat-column-name')).map(text);
const rangeLabel = (el: HTMLElement) => text(el.querySelector('.mat-mdc-paginator-range-label'));
const liveRegion = (el: HTMLElement) => text(el.querySelector('p.result-count'));
function nextPage(fixture: PageFixture): void {
  (fixture.nativeElement as HTMLElement)
    .querySelector<HTMLElement>('.mat-mdc-paginator-navigation-next')
    ?.click();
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
  it('shows the heading, the six columns and the first 5 employees by name (AC1)', fakeAsync(() => {
    const { el } = createPage();
    expect(text(el.querySelector('h1'))).toBe('Employees');
    expect(Array.from(el.querySelectorAll('th.mat-mdc-header-cell')).map(text)).toEqual([
      'Name',
      'Email',
      'Department',
      'Job title',
      'Status',
      'Actions',
    ]);
    expect(names(el)).toEqual([
      'Aisha Khan',
      'Ethan Brown',
      'Liam Chen',
      'Lucas Martin',
      'Maya Patel',
    ]);
    expect(
      Array.from(el.querySelectorAll('tr.mat-mdc-row')[0].querySelectorAll('td')).map(text),
    ).toEqual([
      'Aisha Khan',
      'aisha.khan@example.com',
      'Sales',
      'Sales Operations Analyst',
      'Active',
      'Edit',
    ]);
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
    expect(text(el.querySelector('[role="alert"]'))).toBe(
      "Employees couldn't be loaded. Try again later.",
    );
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

function selectTrigger(el: HTMLElement, label: string): HTMLElement {
  const field = Array.from(el.querySelectorAll('mat-form-field')).find(
    (f) => text(f.querySelector('mat-label')) === label,
  );
  const trigger = field?.querySelector<HTMLElement>('.mat-mdc-select-trigger');
  if (!trigger) throw new Error(`No select labelled "${label}"`);
  return trigger;
}
const selectedText = (el: HTMLElement, label: string) => text(selectTrigger(el, label));
function typeSearch(fixture: PageFixture, value: string): void {
  const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
    'input[type="search"]',
  );
  if (!input) throw new Error('No search box');
  input.value = value;
  input.dispatchEvent(new Event('input'));
  fixture.detectChanges();
}

// The search is debounced with a timer that flush() doesn't run, so wait it out with tick().
function searchFor(fixture: PageFixture, value: string): void {
  typeSearch(fixture, value);
  tick(SEARCH_DEBOUNCE_MS);
  settle(fixture);
}

describe('EmployeesPageComponent search and filters', () => {
  it('has a labelled search box and the Department and Status choices', fakeAsync(() => {
    const { fixture, el } = createPage();
    expect(
      text(
        el
          .querySelector('input[type="search"]')
          ?.closest('mat-form-field')
          ?.querySelector('mat-label'),
      ),
    ).toBe('Search by name or email');
    expect(selectedText(el, 'Department')).toBe('All departments');
    expect(selectedText(el, 'Status')).toBe('All statuses');
    const departments = openOptions(fixture, selectTrigger(el, 'Department'));
    expect(departments.map(text)).toEqual([
      'All departments',
      'Engineering',
      'Finance',
      'People',
      'Sales',
    ]);
    departments[0].click();
    settle(fixture);
    expect(openOptions(fixture, selectTrigger(el, 'Status')).map(text)).toEqual([
      'All statuses',
      'Active',
      'On leave',
      'Inactive',
    ]);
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
    searchFor(fixture, 'CHEN@EXAMPLE');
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
    searchFor(fixture, 'liam');
    expect(names(el)).toEqual(['Noah Williams']);
  }));
  it('shows "No employees found" when nothing matches (AC4)', fakeAsync(() => {
    const { fixture, el } = createPage();
    searchFor(fixture, 'zzz');
    expect(names(el)).toEqual([]);
    expect(text(el.querySelector('table'))).toContain('No employees found');
    expect(rangeLabel(el)).toBe('0 of 0');
    expect(liveRegion(el)).toBe('No employees found');
  }));
  it('goes back to page 1 when the search changes', fakeAsync(() => {
    const { fixture, el } = createPage();
    nextPage(fixture);
    expect(rangeLabel(el)).toBe('6 – 8 of 8');
    searchFor(fixture, 'example');
    expect(rangeLabel(el)).toBe('1 – 5 of 8');
  }));
});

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
    expect(openOptions(fixture, selectTrigger(el, 'Sort by')).map(text)).toEqual([
      'Name A–Z',
      'Name Z–A',
      'Newest hires',
      'Oldest hires',
    ]);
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
    expect(names(el)).toEqual([
      'Lucas Martin',
      'Aisha Khan',
      'Sofia Rossi',
      'Noah Williams',
      'Olivia Garcia',
    ]);
    expect(nameHeader(el).getAttribute('aria-sort')).toBe('none');
    chooseOption(fixture, selectTrigger(el, 'Sort by'), 'Oldest hires');
    expect(names(el)).toEqual([
      'Liam Chen',
      'Ethan Brown',
      'Maya Patel',
      'Olivia Garcia',
      'Noah Williams',
    ]);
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

describe('EmployeesPageComponent edge cases', () => {
  it('treats a search of only spaces as no search', fakeAsync(() => {
    const { fixture, el } = createPage();
    searchFor(fixture, '   ');
    expect(rangeLabel(el)).toBe('1 – 5 of 8');
    expect(liveRegion(el)).toBe('8 employees found');
  }));
  it('keeps the department filter when the sort changes', fakeAsync(() => {
    const { fixture, el } = createPage();
    chooseOption(fixture, selectTrigger(el, 'Department'), 'Engineering');
    chooseOption(fixture, selectTrigger(el, 'Sort by'), 'Oldest hires');
    expect(names(el)).toEqual(['Liam Chen', 'Maya Patel', 'Sofia Rossi']);
    expect(selectedText(el, 'Department')).toBe('Engineering');
  }));
  it('shows a single match with "1 employee found" and not the load error', fakeAsync(() => {
    const { el } = createPage(of(seed().slice(0, 1)));
    expect(liveRegion(el)).toBe('1 employee found');
    expect(rangeLabel(el)).toBe('1 – 1 of 1');
    expect(el.querySelector('[role="alert"]')).toBeNull();
  }));

  describe('Add, Edit and the saved row', () => {
    const idOf = (firstName: string) => EMPLOYEE_SEED.find((e) => e.firstName === firstName)!.id;
    afterEach(() => history.replaceState(null, ''));

    it('shows an Add employee link to /employees/new with the loaded list', fakeAsync(() => {
      const { el } = createPage();
      const link = Array.from(el.querySelectorAll('a')).find((a) => text(a) === 'Add employee');
      expect(link?.getAttribute('href')).toBe('/employees/new');
    }));
    it('does not show the Add employee link when loading fails', fakeAsync(() => {
      const { el } = createPage(throwError(() => new Error('test-failure')));
      expect(
        Array.from(el.querySelectorAll('a')).some((a) => text(a) === 'Add employee'),
      ).toBeFalse();
    }));
    it('gives every row an Edit link to /employees/<id>/edit labelled with the name', fakeAsync(() => {
      const { el } = createPage();
      const link = el.querySelector('tr.mat-mdc-row td.mat-column-actions a')!;
      expect(link.getAttribute('href')).toBe('/employees/' + idOf('Aisha') + '/edit');
      expect(link.getAttribute('aria-label')).toBe('Edit Aisha Khan');
    }));
    const spyOnNavigation = () => {
      const router = TestBed.inject(Router);
      return {
        router,
        navigate: spyOn(router, 'navigate').and.resolveTo(true),
        navigateByUrl: spyOn(router, 'navigateByUrl').and.resolveTo(true),
      };
    };
    const firstRowElement = (el: HTMLElement, selector: string) =>
      el.querySelector('tr.mat-mdc-row')!.querySelector<HTMLElement>(selector)!;

    it("makes each name a link to that employee's details", fakeAsync(() => {
      const { el } = createPage();
      const link = firstRowElement(el, 'td.mat-column-name a');
      expect(text(link)).toBe('Aisha Khan');
      expect(link.getAttribute('href')).toBe('/employees/' + idOf('Aisha'));
      expect(
        Array.from(el.querySelectorAll('td.mat-column-name')).map(
          (cell) => cell.querySelectorAll('a').length,
        ),
      ).toEqual([1, 1, 1, 1, 1]);
    }));
    it("clicking a row outside the name and Edit opens that employee's details", fakeAsync(() => {
      const { el } = createPage();
      const { navigate } = spyOnNavigation();
      firstRowElement(el, 'td.mat-column-email').click();
      expect(navigate).toHaveBeenCalledOnceWith(['/employees', idOf('Aisha')]);
    }));
    it("clicking a row's Edit link opens only the Edit page", fakeAsync(() => {
      const { el } = createPage();
      const { router, navigate, navigateByUrl } = spyOnNavigation();
      firstRowElement(el, 'td.mat-column-actions a').click();
      expect(navigate).not.toHaveBeenCalled();
      expect(navigateByUrl).toHaveBeenCalledTimes(1);
      expect(router.serializeUrl(navigateByUrl.calls.mostRecent().args[0] as UrlTree)).toBe(
        '/employees/' + idOf('Aisha') + '/edit',
      );
    }));
    it('clicking a name link opens details once, through the link only', fakeAsync(() => {
      const { el } = createPage();
      const { router, navigate, navigateByUrl } = spyOnNavigation();
      firstRowElement(el, 'td.mat-column-name a').click();
      expect(navigate).not.toHaveBeenCalled();
      expect(navigateByUrl).toHaveBeenCalledTimes(1);
      expect(router.serializeUrl(navigateByUrl.calls.mostRecent().args[0] as UrlTree)).toBe(
        '/employees/' + idOf('Aisha'),
      );
    }));
    it('marks every row for the pointer cursor', fakeAsync(() => {
      const { el } = createPage();
      const rows = Array.from(el.querySelectorAll('tr.mat-mdc-row'));
      expect(rows.length).toBe(5);
      expect(rows.every((row) => row.classList.contains('row-link'))).toBeTrue();
    }));
    it('arriving with the id of an employee on page 2 opens page 2 with that row highlighted', fakeAsync(() => {
      history.replaceState({ savedEmployeeId: idOf('Sofia') }, '');
      const { el } = createPage();
      expect(rangeLabel(el)).toBe('6 – 8 of 8');
      const highlighted = el.querySelectorAll('tr.saved-row');
      expect(highlighted.length).toBe(1);
      expect(text(highlighted[0].querySelector('td.mat-column-name'))).toBe('Sofia Rossi');
    }));
    it('arriving with an id on page 1 highlights that row on page 1', fakeAsync(() => {
      history.replaceState({ savedEmployeeId: idOf('Maya') }, '');
      const { el } = createPage();
      expect(rangeLabel(el)).toBe('1 – 5 of 8');
      expect(text(el.querySelector('tr.saved-row td.mat-column-name'))).toBe('Maya Patel');
    }));
    it('an unknown saved id opens page 1 with no highlighted row', fakeAsync(() => {
      history.replaceState({ savedEmployeeId: 999 }, '');
      const { el } = createPage();
      expect(rangeLabel(el)).toBe('1 – 5 of 8');
      expect(el.querySelector('.saved-row')).toBeNull();
    }));
    it('no navigation state opens page 1 with no highlighted row', fakeAsync(() => {
      const { el } = createPage();
      expect(rangeLabel(el)).toBe('1 – 5 of 8');
      expect(el.querySelector('.saved-row')).toBeNull();
    }));
    it('after the jump, changing the search returns to page 1 as before', fakeAsync(() => {
      history.replaceState({ savedEmployeeId: idOf('Sofia') }, '');
      const { fixture, el } = createPage();
      searchFor(fixture, 'example');
      expect(rangeLabel(el)).toBe('1 – 5 of 8');
    }));
  });
});
