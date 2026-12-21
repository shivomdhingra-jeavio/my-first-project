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
const names = (employees: readonly Employee[]) =>
  employees.map((e) => `${e.firstName} ${e.lastName}`);
const matching = (filter: Partial<EmployeeListFilter>) =>
  names(EMPLOYEE_SEED.filter((e) => matchesEmployeeFilter(e, { ...ALL, ...filter })));
const BY_NAME = [
  'Aisha Khan',
  'Ethan Brown',
  'Liam Chen',
  'Lucas Martin',
  'Maya Patel',
  'Noah Williams',
  'Olivia Garcia',
  'Sofia Rossi',
];
const NEWEST = [
  'Lucas Martin',
  'Aisha Khan',
  'Sofia Rossi',
  'Noah Williams',
  'Olivia Garcia',
  'Maya Patel',
  'Ethan Brown',
  'Liam Chen',
];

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
    expect(matching({ department: 'Engineering' })).toEqual([
      'Maya Patel',
      'Liam Chen',
      'Sofia Rossi',
    ]);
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
    expect(EMPLOYEE_SORT_OPTIONS.map((o) => o.label)).toEqual([
      'Name A–Z',
      'Name Z–A',
      'Newest hires',
      'Oldest hires',
    ]);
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
