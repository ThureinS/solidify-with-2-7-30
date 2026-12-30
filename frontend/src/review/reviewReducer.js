import { addDays, formatDateNear } from '../dates';
import { countByDate, isDue } from '../notes';
import { afterReview, afterSkip, startOfLife } from './schedule';

// What the pages remember, for the demo and for a signed-in person. The reducer
// is pure, it never changes the old state, so "undo" can simply return to the
// state before the last action.
export function startState({ today, notes, history, message = '', forgottenIds = [], elsewhere = NOTHING_ELSEWHERE }) {
  return {
    today,
    notes, // the notes in the browser: all of them in the demo, else those of today and the opened ones
    elsewhere, // only the numbers of the notes that are not in the browser
    // The answers of every day: { '2026-12-28': { answered: 5, remembered: 4, forgot: 1 } }
    history,
    forgottenIds, // forgotten today, asked once more after the other notes
    pickedId: null, // "Answer it now" puts this note on top of the deck
    noteIsOpen: false, // true after "Show my note"
    typedAnswer: '',
    message,
    messageNumber: 0, // counts the messages, so the same text twice is still a new one
    landedOn: null, // the date, or 'finished', where the last card went
    wentBack: false, // the last card was forgotten and is under the deck again
    before: null, // the state that "undo" returns to
  };
}

const NOTHING_ELSEWHERE = { coming: {}, finished: 0 };

// The number of notes for each coming day: { '2026-12-31': 4, ... }
export function comingDays({ notes, today, elsewhere }) {
  const counts = { ...elsewhere.coming };
  for (const [date, count] of Object.entries(countByDate(notes, today))) {
    counts[date] = (counts[date] ?? 0) + count;
  }
  return counts;
}

export function finishedCount({ notes, elsewhere }) {
  return elsewhere.finished + notes.filter((note) => note.isComplete).length;
}

// Every note that is due today is in the browser, so only the coming ones can
// be elsewhere.
export function activeCount({ notes, elsewhere }) {
  const coming = Object.values(elsewhere.coming).reduce((sum, count) => sum + count, 0);
  return coming + notes.filter((note) => !note.isComplete).length;
}

// Takes notes that are now in the browser out of the numbers for the others.
export function withoutNotes(elsewhere, notes, today) {
  const coming = { ...elsewhere.coming };
  for (const [date, count] of Object.entries(countByDate(notes, today))) {
    const left = (coming[date] ?? 0) - count;
    if (left > 0) coming[date] = left;
    else delete coming[date];
  }
  const finished = notes.filter((note) => note.isComplete).length;
  return { coming, finished: Math.max(0, elsewhere.finished - finished) };
}

export function answersOn(history, date) {
  return history[date] ?? { answered: 0, remembered: 0, forgot: 0 };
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
    [date]: {
      answered: day.answered + 1,
      remembered: day.remembered + (remembered ? 1 : 0),
      forgot: day.forgot + (remembered ? 0 : 1),
    },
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
    messageNumber: state.messageNumber + 1,
    before: state,
  };

  const { isComplete, nextReviewDate } = { ...note, ...changes };
  if (!remembered) {
    const message = waitingNotes(next).length > 1 ? 'Again later today.' : 'Try it again now.';
    return { ...next, message, landedOn: null, wentBack: true };
  }
  if (isComplete) {
    return {
      ...next,
      message: 'This note is finished.',
      landedOn: 'finished',
      wentBack: false,
    };
  }
  return {
    ...next,
    message: `Good. Again on ${formatDateNear(nextReviewDate, state.today)}.`,
    landedOn: nextReviewDate,
    wentBack: false,
  };
}

function skip(state) {
  const note = waitingNotes(state)[0];
  const next = {
    ...state,
    pickedId: null,
    noteIsOpen: false,
    typedAnswer: '',
    messageNumber: state.messageNumber + 1,
    wentBack: false,
    before: state,
  };

  // A forgotten note already has its new date. Skipping only ends the practice.
  if (state.forgottenIds.includes(note.id)) {
    return {
      ...next,
      forgottenIds: state.forgottenIds.filter((id) => id !== note.id),
      message: `Again on ${formatDateNear(note.nextReviewDate, state.today)}.`,
      landedOn: note.nextReviewDate,
    };
  }
  const review = { date: state.today, result: 'SKIPPED', grade: null };
  return {
    ...next,
    notes: changeNote(state.notes, note.id, { ...afterSkip(state.today), reviews: withReview(note, review) }),
    message: 'Skipped until tomorrow.',
    landedOn: addDays(state.today, 1),
  };
}

const NOTHING_TO_SAY = { message: '', landedOn: null, wentBack: false, before: null };

// For the actions of the other pages: say what happened and offer "undo".
function change(state, changes, message) {
  const messageNumber = state.messageNumber + 1;
  return {
    ...state,
    ...NOTHING_TO_SAY,
    noteIsOpen: false,
    typedAnswer: '',
    ...changes,
    message,
    messageNumber,
    before: state,
  };
}

// A note as it is right after "Add note". The API answers with the same fields.
export function newNote({ id, question, text, today }) {
  return { id, question, text, dateAdded: today, reviews: [], ...startOfLife('FIXED', today) };
}

function addNote(state, note) {
  return change(state, { notes: [...state.notes, note] }, `Added for ${formatDateNear(note.nextReviewDate, state.today)}.`);
}

// A note that was not in the browser yet, for its own page.
function loadNote(state, note) {
  if (state.notes.some(({ id }) => id === note.id)) return state;
  return {
    ...state,
    notes: [...state.notes, note],
    elsewhere: withoutNotes(state.elsewhere, [note], state.today),
  };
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
    mode ? `${mode === 'ADAPTIVE' ? 'Adaptive dates' : 'Dates after 2, 7, 30 days'}. Started over today.` : 'Started over today.',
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
      return addNote(state, action.note);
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
    case 'loadNote':
      return loadNote(state, action.note);
    // What the server saved. It is the same as what the browser counted out;
    // if not, the server is right.
    case 'saved':
      return { ...state, notes: changeNote(state.notes, action.note.id, action.note) };
    case 'start':
      return action.state;
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}
