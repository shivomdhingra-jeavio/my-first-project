import { formatHireDate } from './employee-details-rules';

describe('formatHireDate', () => {
  it('formats a hire date as month name, day and year', () => {
    expect(formatHireDate('2019-03-11')).toBe('March 11, 2019');
  });
  it('handles the first and last day of a year and a leap day', () => {
    expect(formatHireDate('2024-01-01')).toBe('January 1, 2024');
    expect(formatHireDate('2024-12-31')).toBe('December 31, 2024');
    expect(formatHireDate('2024-02-29')).toBe('February 29, 2024');
  });
  it('names all twelve months', () => {
    const formatted = Array.from({ length: 12 }, (_, i) =>
      formatHireDate(`2023-${String(i + 1).padStart(2, '0')}-15`),
    );
    expect(formatted).toEqual([
      'January 15, 2023',
      'February 15, 2023',
      'March 15, 2023',
      'April 15, 2023',
      'May 15, 2023',
      'June 15, 2023',
      'July 15, 2023',
      'August 15, 2023',
      'September 15, 2023',
      'October 15, 2023',
      'November 15, 2023',
      'December 15, 2023',
    ]);
  });
  it('keeps the calendar day of the string, with no time-zone shift', () => {
    expect(formatHireDate('2024-04-01')).toBe('April 1, 2024');
    expect(formatHireDate('2017-08-21')).toBe('August 21, 2017');
  });
});
