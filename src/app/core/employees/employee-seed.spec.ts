import { EMPLOYEE_SEED } from './employee-seed';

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
