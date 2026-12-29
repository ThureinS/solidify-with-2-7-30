import { daysBetween, formatDate, inDays, plural } from './dates';

// Questions about notes that more than one page asks.
export function isDue(note, today) {
  return !note.isComplete && note.nextReviewDate <= today;
}

// The number of notes for each coming day: { '2026-12-31': 4, ... }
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
  return `${formatDate(note.nextReviewDate)}, ${inDays(days)}`;
}
