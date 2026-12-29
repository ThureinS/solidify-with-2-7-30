import { addDays, daysBetween, formatDate, inDays } from '../dates';
import { afterReview, afterSkip } from './schedule';
import { sampleNotes } from './sampleNotes';

// Everything the demo remembers. It lives in the page only: a refresh starts
// it again. The reducer is pure, it never changes the old state, so "undo" can
// simply return to the state before the last action.
export function startDemo(today) {
  return {
    today,
    notes: sampleNotes(today),
    forgottenIds: [], // forgotten today, asked once more after the other notes
    answeredCount: 0,
    noteIsOpen: false, // true after "Show my note"
    typedAnswer: '',
    message: 'These are sample notes. Answer one and see on which day it comes back.',
    landedOn: null, // the date, or 'finished', where the last card went
    wentBack: false, // the last card was forgotten and is under the deck again
    before: null, // the state that "undo" returns to
  };
}

export function isDue(note, today) {
  return !note.isComplete && note.nextReviewDate <= today;
}

// The notes that are still open today: first the due ones, then the forgotten.
export function waitingNotes({ notes, today, forgottenIds }) {
  const due = notes.filter((note) => isDue(note, today));
  const forgotten = forgottenIds.map((id) => notes.find((note) => note.id === id));
  return [...due, ...forgotten];
}

function changeNote(notes, id, changes) {
  return notes.map((note) => (note.id === id ? { ...note, ...changes } : note));
}

function withReview(note, review) {
  return [...note.reviews, review];
}

function answer(state, remembered) {
  const { today } = state;
  const note = waitingNotes(state)[0];
  const isSecondTry = state.forgottenIds.includes(note.id);

  // The second try on the same day is practice. It does not move the date.
  const changes = isSecondTry ? {} : afterReview(note, today, remembered);
  const review = { date: today, result: 'REVIEWED', grade: remembered ? 'GOOD' : 'AGAIN' };
  const notes = isSecondTry
    ? state.notes
    : changeNote(state.notes, note.id, { ...changes, reviews: withReview(note, review) });

  const others = state.forgottenIds.filter((id) => id !== note.id);
  const next = {
    ...state,
    notes,
    forgottenIds: remembered ? others : [...others, note.id],
    answeredCount: state.answeredCount + (isSecondTry ? 0 : 1),
    noteIsOpen: false,
    typedAnswer: '',
    before: state,
  };

  const { isComplete, nextReviewDate } = { ...note, ...changes };
  const day = formatDate(nextReviewDate);
  if (!remembered) {
    const message =
      waitingNotes(next).length > 1
        ? `We will ask you again later today, then on ${day}.`
        : `Try it again now. Then it comes back on ${day}.`;
    return { ...next, message, landedOn: null, wentBack: true };
  }
  if (isComplete) {
    return {
      ...next,
      message: 'That was the last review. This note is finished.',
      landedOn: 'finished',
      wentBack: false,
    };
  }
  return {
    ...next,
    message: `Good. We will ask you again on ${day}, ${inDays(daysBetween(today, nextReviewDate))}.`,
    landedOn: nextReviewDate,
    wentBack: false,
  };
}

function skip(state) {
  const note = waitingNotes(state)[0];
  const next = { ...state, noteIsOpen: false, typedAnswer: '', wentBack: false, before: state };

  // A forgotten note already has its new date. Skipping only ends the practice.
  if (state.forgottenIds.includes(note.id)) {
    return {
      ...next,
      forgottenIds: state.forgottenIds.filter((id) => id !== note.id),
      message: `Enough for today. It comes back on ${formatDate(note.nextReviewDate)}.`,
      landedOn: note.nextReviewDate,
    };
  }
  const review = { date: state.today, result: 'SKIPPED', grade: null };
  return {
    ...next,
    notes: changeNote(state.notes, note.id, { ...afterSkip(state.today), reviews: withReview(note, review) }),
    message: 'Skipped. We will ask you tomorrow.',
    landedOn: addDays(state.today, 1),
  };
}

const NOTHING_TO_SAY = { message: '', landedOn: null, wentBack: false, before: null };

export function reviewReducer(state, action) {
  switch (action.type) {
    case 'show':
      return { ...state, ...NOTHING_TO_SAY, noteIsOpen: true, typedAnswer: action.typedAnswer };
    case 'remembered':
      return answer(state, true);
    case 'forgot':
      return answer(state, false);
    case 'skip':
      return skip(state);
    case 'undo':
      return state.before ? { ...state.before, ...NOTHING_TO_SAY } : state;
    case 'restart':
      return startDemo(action.today);
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}
