import { addDays, daysBetween, formatDate, inDays } from '../dates';
import { isDue } from '../notes';
import { sampleHistory, withNoteReviews } from './sampleHistory';
import { sampleNotes } from './sampleNotes';
import { afterReview, afterSkip, startOfLife } from './schedule';

// Everything the demo remembers. It lives in the page only: a refresh starts
// it again. The reducer is pure, it never changes the old state, so "undo" can
// simply return to the state before the last action.
export function startDemo(today) {
  const notes = sampleNotes(today);
  return {
    today,
    notes,
    // The answers of every day: { '2026-12-28': { remembered: 4, forgot: 1 } }
    history: withNoteReviews(sampleHistory(today), notes),
    forgottenIds: [], // forgotten today, asked once more after the other notes
    pickedId: null, // "Answer it now" puts this note on top of the deck
    nextNoteNumber: 1, // for the ids of the notes that the visitor adds
    noteIsOpen: false, // true after "Show my note"
    typedAnswer: '',
    message: 'These are sample notes. Answer one and see on which day it comes back.',
    landedOn: null, // the date, or 'finished', where the last card went
    wentBack: false, // the last card was forgotten and is under the deck again
    before: null, // the state that "undo" returns to
  };
}

export function answersOn(history, date) {
  return history[date] ?? { remembered: 0, forgot: 0 };
}

// The notes that are still open today: the picked one, the due ones, then the
// forgotten ones.
export function waitingNotes({ notes, today, forgottenIds, pickedId }) {
  const due = notes.filter((note) => isDue(note, today));
  const forgotten = forgottenIds.map((id) => notes.find((note) => note.id === id));
  const waiting = [...due, ...forgotten];
  return [...waiting.filter((note) => note.id === pickedId), ...waiting.filter((note) => note.id !== pickedId)];
}

function changeNote(notes, id, changes) {
  return notes.map((note) => (note.id === id ? { ...note, ...changes } : note));
}

function withReview(note, review) {
  return [...note.reviews, review];
}

function countAnswer(history, date, remembered) {
  const day = answersOn(history, date);
  return {
    ...history,
    [date]: remembered ? { ...day, remembered: day.remembered + 1 } : { ...day, forgot: day.forgot + 1 },
  };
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
    history: isSecondTry ? state.history : countAnswer(state.history, today, remembered),
    pickedId: null,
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
  const next = { ...state, pickedId: null, noteIsOpen: false, typedAnswer: '', wentBack: false, before: state };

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

// For the actions of the other pages: say what happened and offer "undo".
function change(state, changes, message) {
  return { ...state, ...NOTHING_TO_SAY, noteIsOpen: false, typedAnswer: '', ...changes, message, before: state };
}

function addNote(state, { question, text }) {
  const note = {
    id: `added-${state.nextNoteNumber}`,
    question,
    text,
    dateAdded: state.today,
    reviews: [],
    ...startOfLife('FIXED', state.today),
  };
  return change(
    state,
    { notes: [...state.notes, note], nextNoteNumber: state.nextNoteNumber + 1 },
    `Added. We will ask you on ${formatDate(note.nextReviewDate)}, in 2 days.`,
  );
}

function deleteNote(state, id) {
  return change(
    state,
    {
      notes: state.notes.filter((note) => note.id !== id),
      forgottenIds: state.forgottenIds.filter((forgottenId) => forgottenId !== id),
    },
    'Deleted.',
  );
}

// "Start over" keeps the mode of the note, a change of mode starts it over too.
function startOver(state, id, mode) {
  const note = state.notes.find((candidate) => candidate.id === id);
  return change(
    state,
    {
      notes: changeNote(state.notes, id, startOfLife(mode ?? note.mode, state.today, note.finalIntervalDays)),
      forgottenIds: state.forgottenIds.filter((forgottenId) => forgottenId !== id),
    },
    'The dates start again from today. The history stays.',
  );
}

// A message belongs to the page where it appeared. Only the first line, which
// says that the notes are samples, stays until the visitor does something.
function changePage(state) {
  return {
    ...state,
    ...NOTHING_TO_SAY,
    message: state.before ? '' : state.message,
    noteIsOpen: false,
    typedAnswer: '',
  };
}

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
    case 'add':
      return addNote(state, action);
    case 'edit':
      return change(
        state,
        { notes: changeNote(state.notes, action.id, { question: action.question, text: action.text }) },
        'Saved.',
      );
    case 'delete':
      return deleteNote(state, action.id);
    case 'startOver':
      return startOver(state, action.id, action.mode);
    case 'pick':
      return { ...state, pickedId: action.id };
    case 'changePage':
      return changePage(state);
    case 'restart':
      return startDemo(action.today);
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}
