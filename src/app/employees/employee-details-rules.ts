import { fromIsoDate } from './employee-form-rules';

const MONTH_NAMES: readonly string[] = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** 'YYYY-MM-DD' to en-US long form ('March 11, 2019'): local date parts, so no time-zone or locale effect. */
export function formatHireDate(iso: string): string {
  const date = fromIsoDate(iso);
  return `${MONTH_NAMES[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
}
