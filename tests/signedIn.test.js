import { describe, it, expect } from 'vitest';
import { recallAfter } from '../frontend/src/review/fsrs.js';
import { activeCount, comingDays, finishedCount, newNote, reviewReducer, startState, withoutNotes } from '../frontend/src/review/reviewReducer.js';
import { toNote } from '../frontend/src/signedIn/loadNotes.js';
import { serverCalls } from '../frontend/src/signedIn/serverCalls.js';
import fsrs from '../src/services/fsrs.service.js';

const TODAY = '2026-12-29';
const TOMORROW = '2026-12-30';
const note = (id, nextReviewDate, extra) => ({
  ...newNote({ id, question: 'Q?', text: 'A note', today: '2026-12-20' }),
  nextReviewDate,
  ...extra,
});

// Two notes are in the browser. Three coming ones and one finished one are not.
const start = () =>
  startState({
    today: TODAY,
    notes: [note('a', TODAY), note('b', TODAY)],
    history: {},
    elsewhere: { coming: { [TOMORROW]: 2, '2027-01-05': 1 }, finished: 1 },
  });
const act = (state, type, extra) => reviewReducer(state, { type, ...extra });

describe('counts of notes that are not in the browser', () => {
  it('are added to the notes in the browser', () => {
    const state = act(start(), 'remembered');
    expect(comingDays(state)).toEqual({ [TOMORROW]: 2, '2027-01-05': 2 });
    expect(activeCount(state)).toBe(5);
    expect(finishedCount(state)).toBe(1);
  });

  it('a note that is loaded for its own page is not counted twice', () => {
    const loaded = act(start(), 'loadNote', { note: note('c', TOMORROW) });
    expect(comingDays(loaded)).toEqual(comingDays(start()));
    expect(activeCount(loaded)).toBe(activeCount(start()));

    const finished = act(start(), 'loadNote', { note: note('d', TOMORROW, { isComplete: true }) });
    expect(finishedCount(finished)).toBe(1);
  });

  it('deleting a loaded note takes it out of its day, undo puts it back', () => {
    const loaded = act(start(), 'loadNote', { note: note('c', TOMORROW) });
    const deleted = act(loaded, 'delete', { id: 'c' });
    expect(comingDays(deleted)[TOMORROW]).toBe(1);
    expect(comingDays(act(deleted, 'undo'))).toEqual(comingDays(start()));
  });

  it('a day without notes left disappears', () => {
    expect(withoutNotes({ coming: { [TOMORROW]: 1 }, finished: 0 }, [note('c', TOMORROW)], TODAY).coming).toEqual({});
  });
});

describe('requests for an action', () => {
  it('every action that changes a note can be saved and taken back', () => {
    for (const action of [
      { type: 'remembered' },
      { type: 'forgot' },
      { type: 'skip' },
      { type: 'delete', id: 'a' },
      { type: 'startOver', id: 'a' },
      { type: 'startOver', id: 'a', mode: 'ADAPTIVE' },
    ]) {
      expect(serverCalls(start(), action)).toEqual({ save: expect.any(Function), undo: expect.any(Function) });
    }
  });

  it('the second try sends nothing, and neither does its undo', () => {
    const secondTry = act(act(start(), 'forgot'), 'remembered'); // now only the forgotten note is left
    for (const type of ['remembered', 'forgot', 'skip']) {
      expect(serverCalls(secondTry, { type })).toEqual({ save: null, undo: null });
    }
  });

  it('opening the note is not an action to save', () => {
    expect(serverCalls(start(), { type: 'show' })).toBeNull();
  });
});

describe('a note from the API', () => {
  it('gets the fields that the API leaves out for its mode', () => {
    expect(toNote({ id: 'a', mode: 'ADAPTIVE', text: 'Long text', stability: 3 })).toMatchObject({
      isComplete: false,
      stage: 0,
      stability: 3,
      text: 'Long text',
    });
  });

  it('shows in a list that the text goes on', () => {
    expect(toNote({ id: 'a', preview: 'Short' }).text).toBe('Short');
    expect(toNote({ id: 'a', preview: 'x'.repeat(80) }).text).toBe(`${'x'.repeat(80)}…`);
  });
});

it('the memory curve has the same numbers as the server', () => {
  for (const [stability, days] of [[2.3, 0], [2.3, 2], [40, 100]]) {
    expect(recallAfter(stability, days)).toBeCloseTo(fsrs.retrievability(stability, days), 10);
  }
});
