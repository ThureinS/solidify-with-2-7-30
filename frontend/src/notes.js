import { daysBetween, formatDateNear, inDays, plural } from './dates';

// Questions about notes that more than one page asks.
export function isDue(note, today) {
  return !note.isComplete && note.nextReviewDate <= today;
}

// The number of these notes for each coming day: { '2026-12-31': 4, ... }
export function countByDate(notes, today) {
  const counts = {};
  for (const note of notes) {
    if (!note.isComplete && note.nextReviewDate > today) {
      counts[note.nextReviewDate] = (counts[note.nextReviewDate] ?? 0) + 1;
    }
  }
  return counts;
}

// "Finished", "Due today", "3 days late", "31 Dec, in 2 days"
export function noteStatus(note, today) {
  if (note.isComplete) return 'Finished';
  const days = daysBetween(today, note.nextReviewDate);
  if (days < 0) return `${plural(-days, 'day')} late`;
  if (days === 0) return 'Due today';
  return `${formatDateNear(note.nextReviewDate, today)}, ${inDays(days)}`;
}

// A long text gets smaller letters, so it does not fill the whole card.
export function isLongText(text) {
  return text.length > 90;
}

// Finished notes last, the others by their next date.
function byNextDate(a, b) {
  const aIsLast = Boolean(a.isComplete); // a note with adaptive dates may not have the field
  if (aIsLast !== Boolean(b.isComplete)) return aIsLast ? 1 : -1;
  return a.nextReviewDate.localeCompare(b.nextReviewDate);
}

// The search of the demo. signedIn/noteRequests.js asks the API the same.
// query: show is 'active', 'finished' or 'all'; due is one date or nothing.
export function findInNotes(notes, { show, search, due, limit }) {
  const words = search.trim().toLowerCase();
  const found = notes
    .filter((note) => show === 'all' || Boolean(note.isComplete) === (show === 'finished'))
    .filter((note) => !due || note.nextReviewDate === due)
    .filter((note) => `${note.question ?? ''} ${note.text}`.toLowerCase().includes(words))
    .sort(byNextDate);
  return { notes: found.slice(0, limit), total: found.length };
}
