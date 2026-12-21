import {
  EMAIL_MAX_LENGTH,
  EMPLOYEE_DEPARTMENTS,
  FIRST_NAME_MAX_LENGTH,
  JOB_TITLE_MAX_LENGTH,
  LAST_NAME_MAX_LENGTH,
  fromIsoDate,
  isBlank,
  isValidEmail,
  parseEmployeeId,
  toEmployeeDraft,
  toIsoDate,
} from './employee-form-rules';

describe('employee-form-rules', () => {
  it('isBlank treats null, undefined, empty and whitespace-only as blank', () => {
    for (const v of [null, undefined, '', '   ', '\t\n']) {
      expect(isBlank(v)).toBeTrue();
    }
    expect(isBlank('a')).toBeFalse();
    expect(isBlank(' a ')).toBeFalse();
  });

  it('isValidEmail accepts name@domain.tld after trimming and rejects the rest', () => {
    expect(isValidEmail('a.b@example.com')).toBeTrue();
    expect(isValidEmail('  a.b@example.com  ')).toBeTrue();
    for (const v of [
      'a@b',
      'a b@example.com',
      '@example.com',
      'a@example.',
      'a@@example.com',
      '',
    ]) {
      expect(isValidEmail(v)).withContext(v).toBeFalse();
    }
  });

  it('toIsoDate uses local date parts, zero-padded', () => {
    expect(toIsoDate(new Date(2024, 0, 31, 23, 59, 59))).toBe('2024-01-31');
    expect(toIsoDate(new Date(2024, 0, 1, 0, 0, 1))).toBe('2024-01-01');
    expect(toIsoDate(new Date(2024, 8, 5))).toBe('2024-09-05');
  });

  it('fromIsoDate gives local midnight of that day and round-trips', () => {
    const d = fromIsoDate('2024-03-05');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2024, 2, 5, 0]);
    expect(toIsoDate(fromIsoDate('2024-02-29'))).toBe('2024-02-29');
    expect(toIsoDate(fromIsoDate('2030-12-31'))).toBe('2030-12-31');
  });

  it('toEmployeeDraft trims every text value, keeps email case and has no id', () => {
    const draft = toEmployeeDraft({
      firstName: '  Zara ',
      lastName: ' Young',
      email: ' Zara.Young@Example.com ',
      department: 'Finance',
      jobTitle: ' Accountant  ',
      hireDate: new Date(2024, 4, 6),
      status: 'active',
    });
    expect(draft).toEqual({
      firstName: 'Zara',
      lastName: 'Young',
      email: 'Zara.Young@Example.com',
      department: 'Finance',
      jobTitle: 'Accountant',
      hireDate: '2024-05-06',
      status: 'active',
    });
    expect('id' in draft).toBeFalse();
  });

  it('parseEmployeeId accepts only positive whole numbers written as plain digits', () => {
    expect(parseEmployeeId('1')).toBe(1);
    expect(parseEmployeeId('42')).toBe(42);
    for (const v of [null, '', '0', '-1', '1.5', '1abc', ' 1', '01', '1e3', '9007199254740993']) {
      expect(parseEmployeeId(v)).withContext(String(v)).toBeNull();
    }
  });

  it('exposes the departments and the length limits', () => {
    expect(EMPLOYEE_DEPARTMENTS).toEqual(['Engineering', 'Finance', 'People', 'Sales']);
    expect([
      FIRST_NAME_MAX_LENGTH,
      LAST_NAME_MAX_LENGTH,
      JOB_TITLE_MAX_LENGTH,
      EMAIL_MAX_LENGTH,
    ]).toEqual([50, 50, 100, 254]);
  });
});
