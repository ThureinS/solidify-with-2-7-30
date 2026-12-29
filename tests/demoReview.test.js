import { describe, it, expect } from 'vitest';
import { startDemo } from '../frontend/src/demo/startDemo.js';
import { answersOn, newNote, reviewReducer, waitingNotes } from '../frontend/src/review/reviewReducer.js';

const TODAY = '2026-12-29';
const start = () => startDemo(TODAY);
const play = (state, ...types) =>
  types.reduce((current, type) => reviewReducer(current, { type, typedAnswer: '', today: TODAY }), state);
const first = (state) => waitingNotes(state)[0];
const find = (state, id) => state.notes.find((note) => note.id === id);

// Remember every note until only `count` are left.
function playUntil(state, count) {
  let current = state;
  while (waitingNotes(current).length > count) current = play(current, 'remembered');
  return current;
}

describe('demo review', () => {
  it('a remembered note leaves today and lands on its new date', () => {
    const { id } = first(start());
    const state = play(start(), 'show', 'remembered');
    expect(find(state, id).nextReviewDate).toBe('2027-01-05');
    expect(state.landedOn).toBe('2027-01-05');
    expect(answersOn(state.history, TODAY)).toEqual({ answered: 1, remembered: 1, forgot: 0 });
    expect(waitingNotes(state).map((note) => note.id)).not.toContain(id);
  });

  it('a forgotten note comes back last on the same day', () => {
    const { id } = first(start());
    const state = play(start(), 'show', 'forgot');
    expect(find(state, id)).toMatchObject({ stage: 0, nextReviewDate: '2026-12-31' });
    expect(waitingNotes(state).at(-1).id).toBe(id);
    expect(state).toMatchObject({ landedOn: null, wentBack: true });
    expect(answersOn(state.history, TODAY)).toEqual({ answered: 1, remembered: 0, forgot: 1 });
  });

  it('the second try is practice: it moves no date and counts no answer', () => {
    const { id } = first(start());
    const secondTry = playUntil(play(start(), 'forgot'), 1);
    expect(first(secondTry).id).toBe(id);
    for (const answer of ['remembered', 'forgot']) {
      const state = play(secondTry, 'show', answer);
      expect(find(state, id)).toEqual(find(secondTry, id));
      expect(state.history).toBe(secondTry.history);
    }
    expect(waitingNotes(play(secondTry, 'remembered'))).toHaveLength(0);
    expect(waitingNotes(play(secondTry, 'forgot'))).toHaveLength(1);
  });

  it('skip moves the note to tomorrow, but a second try keeps its date', () => {
    const { id } = first(start());
    expect(find(play(start(), 'skip'), id).nextReviewDate).toBe('2026-12-30');

    const secondTry = playUntil(play(start(), 'forgot'), 1);
    const state = play(secondTry, 'skip');
    expect(find(state, id).nextReviewDate).toBe('2026-12-31');
    expect(waitingNotes(state)).toHaveLength(0);
  });

  it.each(['remembered', 'forgot', 'skip'])('undo takes back "%s" and keeps the typed answer', (action) => {
    const open = reviewReducer(start(), { type: 'show', typedAnswer: 'my words' });
    const state = play(open, action, 'undo');
    expect(state.notes).toEqual(open.notes);
    expect(state.forgottenIds).toEqual([]);
    expect(state).toMatchObject({ noteIsOpen: true, typedAnswer: 'my words', before: null });
    expect(state.history).toEqual(open.history);
  });

  it('undo with nothing to undo changes nothing', () => {
    const state = start();
    expect(play(state, 'undo')).toBe(state);
  });

  it('never changes the old state', () => {
    const state = start();
    const copy = structuredClone(state);
    play(state, 'show', 'forgot', 'remembered', 'skip');
    expect(state).toEqual(copy);
  });
});

describe('demo notes', () => {
  const ID = 'sample-6'; // reviewed once, asked again in 4 days

  it('a new note is asked in 2 days', () => {
    const note = newNote({ id: 'new', question: 'Q?', text: 'A note', today: TODAY });
    const state = reviewReducer(start(), { type: 'add', note });
    expect(find(state, 'new')).toMatchObject({ text: 'A note', nextReviewDate: '2026-12-31', reviews: [] });
    expect(waitingNotes(state)).toEqual(waitingNotes(start()));
  });

  it.each([
    ['edit', { question: 'New?', text: 'New' }],
    ['delete', {}],
    ['startOver', {}],
    ['startOver', { mode: 'ADAPTIVE' }],
  ])('undo takes back "%s" %o', (type, action) => {
    const state = reviewReducer(start(), { type, id: ID, ...action });
    expect(state.notes).not.toEqual(start().notes);
    expect(play(state, 'undo').notes).toEqual(start().notes);
  });

  it('start over keeps the past answers and begins again with 2 days', () => {
    const before = find(start(), ID);
    const after = find(reviewReducer(start(), { type: 'startOver', id: ID }), ID);
    expect(after).toMatchObject({ mode: 'FIXED', stage: 0, nextReviewDate: '2026-12-31', reviews: before.reviews });
  });

  it('a note with adaptive dates is asked today', () => {
    const state = reviewReducer(start(), { type: 'startOver', id: ID, mode: 'ADAPTIVE' });
    expect(waitingNotes(state).map((note) => note.id)).toContain(ID);
  });

  it.each(['delete', 'startOver'])('after "%s" a forgotten note does not wait for its second try', (type) => {
    const { id } = first(start());
    const state = reviewReducer(play(start(), 'forgot'), { type, id });
    expect(waitingNotes(state).map((note) => note.id)).not.toContain(id);
  });

  it('"answer it now" puts the note on top until it is answered', () => {
    const last = waitingNotes(start()).at(-1).id;
    const picked = reviewReducer(start(), { type: 'pick', id: last });
    expect(first(picked).id).toBe(last);
    expect(first(play(picked, 'remembered')).id).toBe(first(start()).id);
  });

  it('a change of page clears the message, but not the line about sample notes', () => {
    expect(play(start(), 'changePage').message).toBe(start().message);
    expect(play(start(), 'skip', 'changePage')).toMatchObject({ message: '', before: null });
  });
});

describe('sample history', () => {
  it('is the same on every visit and has no answers today', () => {
    expect(start().history).toEqual(start().history);
    expect(answersOn(start().history, TODAY)).toEqual({ answered: 0, remembered: 0, forgot: 0 });
  });

  it('counts at least the reviews that the sample notes show', () => {
    const { notes, history } = start();
    const dates = notes.flatMap((note) => note.reviews.map((review) => review.date));
    for (const date of dates) {
      const { remembered } = answersOn(history, date);
      expect(remembered).toBeGreaterThanOrEqual(dates.filter((other) => other === date).length);
    }
  });
});
