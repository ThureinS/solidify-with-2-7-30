// Calendar dates are strings, YYYY-MM-DD, the same as in the API. Date.UTC
// keeps the arithmetic in whole days: no time zone, no daylight saving.
const DAY_MS = 24 * 60 * 60 * 1000;

function toUtc(date) {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

// The backend's "today" must be the user's local calendar date, not UTC --
// new Date().toISOString() gives the UTC date, which is a day off from the
// user's actual local date near midnight. This is the same date-safety
// concern the backend was built around, now on the client side of it.
export function todayLocal() {
  const d = new Date();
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
