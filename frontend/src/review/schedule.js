import { addDays, daysBetween } from '../dates';
import { firstMemory, intervalDays, nextMemory } from './fsrs';

// The date rules in the browser. The demo has no server, and a signed-in person
// sees the next card at once, before the server answers. The source of the rules
// is src/services/schedule.service.js; tests/demoSchedule.test.js compares them.
export const FIRST_GAP = 2;
export const SECOND_GAP = 7;
export const LAST_GAP = 30;

// The three days a new note is asked, if it is remembered each time.
export function askDates(today) {
  const first = addDays(today, FIRST_GAP);
  const second = addDays(first, SECOND_GAP);
  return [first, second, addDays(second, LAST_GAP)];
}

// Returns only the fields that change after an answer.
export function afterReview(note, today, remembered) {
  return note.mode === 'ADAPTIVE' ? afterAdaptive(note, today, remembered) : afterFixed(note, today, remembered);
}

function afterFixed(note, today, remembered) {
  if (!remembered) return { stage: 0, nextReviewDate: addDays(today, FIRST_GAP) };
  if (note.stage === 0) return { stage: 1, nextReviewDate: addDays(today, SECOND_GAP) };
  if (note.stage === 1) return { stage: 2, nextReviewDate: addDays(today, note.finalIntervalDays) };
  return { isComplete: true };
}

function afterAdaptive(note, today, remembered) {
  const grade = remembered ? 'GOOD' : 'AGAIN';
  const memory =
    note.stability == null ? firstMemory(grade) : nextMemory(note, grade, daysBetween(note.lastReviewDate, today));
  return { ...memory, lastReviewDate: today, nextReviewDate: addDays(today, intervalDays(memory.stability)) };
}

export function afterSkip(today) {
  return { nextReviewDate: addDays(today, 1) };
}

// A new note, "start over" and a change of mode all begin here. An adaptive
// note is asked the first time on the same day.
export function startOfLife(mode, today, finalIntervalDays = LAST_GAP) {
  return {
    mode,
    stage: 0,
    isComplete: false,
    finalIntervalDays,
    nextReviewDate: mode === 'ADAPTIVE' ? today : addDays(today, FIRST_GAP),
    stability: null,
    difficulty: null,
    lastReviewDate: null,
  };
}
