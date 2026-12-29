import { describe, it, expect } from 'vitest';
import { reviewReducer, startDemo, waitingNotes } from '../frontend/src/demo/reviewReducer.js';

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
    expect(state.answeredCount).toBe(1);
    expect(waitingNotes(state).map((note) => note.id)).not.toContain(id);
  });

  it('a forgotten note comes back last on the same day', () => {
    const { id } = first(start());
    const state = play(start(), 'show', 'forgot');
    expect(find(state, id)).toMatchObject({ stage: 0, nextReviewDate: '2026-12-31' });
    expect(waitingNotes(state).at(-1).id).toBe(id);
    expect(state).toMatchObject({ landedOn: null, wentBack: true });
  });

  it('the second try is practice: it moves no date and counts no answer', () => {
    const { id } = first(start());
    const secondTry = playUntil(play(start(), 'forgot'), 1);
    expect(first(secondTry).id).toBe(id);
    for (const answer of ['remembered', 'forgot']) {
      const state = play(secondTry, 'show', answer);
      expect(find(state, id)).toEqual(find(secondTry, id));
      expect(state.answeredCount).toBe(secondTry.answeredCount);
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
    expect(state).toMatchObject({ noteIsOpen: true, typedAnswer: 'my words', answeredCount: 0, before: null });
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
