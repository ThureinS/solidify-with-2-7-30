// Calendar dates are strings, YYYY-MM-DD, the same as in the API. Date.UTC
// keeps the arithmetic in whole days: no time zone, no daylight saving.
const DAY_MS = 24 * 60 * 60 * 1000;
const HALF_A_YEAR = 182; // days

function toUtc(date) {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

// The backend's "today" must be the user's local calendar date, not UTC --
// new Date().toISOString() gives the UTC date, which is a day off from the
// user's actual local date near midnight. This is the same date-safety
// concern the backend was built around, now on the client side of it.
export function todayLocal() {
  return localDateOf(new Date());
}

// The calendar date of a moment, on the clock of this computer. The API sends a
// moment (createdAt) in UTC, where the day changes at another time.
export function localDateOf(moment) {
  const d = new Date(moment);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function addDays(date, days) {
  return new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  return Math.round((toUtc(to) - toUtc(from)) / DAY_MS);
}

// "31 Dec"
export function formatDate(date) {
  return new Date(toUtc(date)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

// "31 Dec 2026"
export function formatDateWithYear(date) {
  return `${formatDate(date)} ${date.slice(0, 4)}`;
}

// "31 Dec", but "3 Jan 2025" when that day is more than half a year away.
// Without a year everybody thinks of the nearest 3 January.
export function formatDateNear(date, today) {
  const isFar = Math.abs(daysBetween(today, date)) > HALF_A_YEAR;
  return isFar ? formatDateWithYear(date) : formatDate(date);
}

export function weekdayLetter(date) {
  return 'SMTWTFS'[new Date(toUtc(date)).getUTCDay()];
}

export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

// "today", "tomorrow", "in 7 days"
export function inDays(days) {
  if (days === 0) return 'today';
  if (days === 1) return 'tomorrow';
  return `in ${plural(days, 'day')}`;
}

// "today", "yesterday", "7 days ago"
export function daysAgo(days) {
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  return `${plural(days, 'day')} ago`;
}

// "Thursday 31 December"
export function formatLongDate(date) {
  return new Date(toUtc(date)).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  });
}

// "Today", "31 Dec" or "3 Jan 2025"
export function formatDateOrToday(date, today) {
  return date === today ? 'Today' : formatDateNear(date, today);
}

// A month is written as its first day: '2026-12-01'.
export function monthOf(date) {
  return `${date.slice(0, 7)}-01`;
}

export function addMonths(month, months) {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(Date.UTC(year, monthNumber - 1 + months, 1)).toISOString().slice(0, 10);
}

export function daysOfMonth(month) {
  const count = daysBetween(month, addMonths(month, 1));
  return Array.from({ length: count }, (_, i) => addDays(month, i));
}

// How many empty places come before the first day when a week starts on Monday.
export function emptyDaysBefore(month) {
  return (new Date(toUtc(month)).getUTCDay() + 6) % 7;
}

// "December"
export function monthName(month) {
  return new Date(toUtc(month)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' });
}

export function isWeekend(date) {
  return [0, 6].includes(new Date(toUtc(date)).getUTCDay());
}
