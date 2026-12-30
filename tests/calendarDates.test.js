import { describe, it, expect } from 'vitest';
import { addMonths, daysOfMonth, emptyDaysBefore, formatDateNear, localDateOf, monthOf } from '../frontend/src/dates.js';

describe('months of the calendar', () => {
  it('crosses a year in both directions', () => {
    expect(addMonths('2026-12-01', 2)).toBe('2027-02-01');
    expect(addMonths('2026-01-01', -9)).toBe('2025-04-01');
    expect(monthOf('2026-12-31')).toBe('2026-12-01');
  });

  it('knows the length of a month, also in a leap year', () => {
    expect(daysOfMonth('2027-02-01')).toHaveLength(28);
    expect(daysOfMonth('2028-02-01').at(-1)).toBe('2028-02-29');
  });

  it('starts the week on Monday', () => {
    expect(emptyDaysBefore('2026-12-01')).toBe(1); // a Tuesday
    expect(emptyDaysBefore('2026-11-01')).toBe(6); // a Sunday
    expect(emptyDaysBefore('2027-02-01')).toBe(0); // a Monday
  });
});

describe('a date as a text', () => {
  const today = '2026-12-30';

  it('has a year when it is more than half a year away', () => {
    expect(formatDateNear('2026-01-03', today)).toBe('3 Jan 2026');
    expect(formatDateNear('2028-02-01', today)).toBe('1 Feb 2028');
  });

  it('has no year when it is near, also over New Year', () => {
    expect(formatDateNear('2027-01-03', today)).toBe('3 Jan');
    expect(formatDateNear('2026-12-27', '2027-01-02')).toBe('27 Dec');
  });
});

it('the date of a moment is the one on the clock of this computer', () => {
  // Half past midnight here, whatever the time zone is.
  const moment = new Date(2026, 11, 31, 0, 30).toISOString();
  expect(localDateOf(moment)).toBe('2026-12-31');
});
