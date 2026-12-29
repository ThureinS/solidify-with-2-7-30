import { describe, it, expect } from 'vitest';
import { afterReview, afterSkip, startOfLife } from '../frontend/src/demo/schedule.js';
import { sampleNotes } from '../frontend/src/demo/sampleNotes.js';
import { addDays } from '../frontend/src/dates.js';
import schedule from '../src/services/schedule.service.js';
import dates from '../src/lib/dates.js';

// The demo runs without the server and has its own copy of the date rules.
// These tests fail when the copy and the real rules no longer agree.
const TODAY = '2026-12-29';

// The same note as the database would give it: Date objects, not strings.
const asItem = (note) => ({
  ...note,
  nextReviewDate: dates.parseDate(note.nextReviewDate),
  lastReviewDate: note.lastReviewDate ? dates.parseDate(note.lastReviewDate) : null,
});

const asNote = ({ nextReviewDate, lastReviewDate, ...rest }) => ({
  ...rest,
  nextReviewDate: dates.toDateString(nextReviewDate),
  ...(lastReviewDate ? { lastReviewDate: dates.toDateString(lastReviewDate) } : {}),
});

const fixed = (stage, extra) => ({
  mode: 'FIXED',
  stage,
  isComplete: false,
  finalIntervalDays: 30,
  nextReviewDate: TODAY,
  ...extra,
});

describe('demo date rules match the server', () => {
  it.each([
    ['on time', fixed(0)],
    ['late', fixed(0, { nextReviewDate: '2026-12-20' })],
    ['second review', fixed(1)],
    ['another final gap', fixed(1, { finalIntervalDays: 60 })],
  ])('remembered, 2-7-30 note: %s', (_, note) => {
    const server = asNote(schedule.applyReview(asItem(note), TODAY));
    expect({ isComplete: false, ...afterReview(note, TODAY, true) }).toEqual(server);
  });

  it('the third review finishes the note', () => {
    expect(schedule.applyReview(asItem(fixed(2)), TODAY).isComplete).toBe(true);
    expect(afterReview(fixed(2), TODAY, true)).toEqual({ isComplete: true });
  });

  it('a forgotten 2-7-30 note starts again, like Reset', () => {
    const { stage, nextReviewDate } = asNote(schedule.fixedStartOfLife(TODAY, 30));
    expect(afterReview(fixed(2), TODAY, false)).toEqual({ stage, nextReviewDate });
  });

  it.each([
    [true, 'GOOD'],
    [false, 'AGAIN'],
  ])('adaptive note, remembered = %s, over six reviews', (remembered, grade) => {
    let note = { mode: 'ADAPTIVE', isComplete: false, nextReviewDate: TODAY, stability: null, difficulty: null };
    let day = TODAY;
    for (let i = 0; i < 6; i += 1) {
      const server = asNote(schedule.applyReview(asItem(note), day, grade));
      const demo = afterReview(note, day, remembered);
      expect(demo.nextReviewDate).toBe(server.nextReviewDate);
      expect(demo.stability).toBeCloseTo(server.stability, 8);
      expect(demo.difficulty).toBeCloseTo(server.difficulty, 8);
      note = { ...note, ...demo };
      day = addDays(note.nextReviewDate, i % 3); // also some late reviews
    }
  });

  it('a new note, start over and a change of mode', () => {
    expect(startOfLife('FIXED', TODAY, 60)).toMatchObject(asNote(schedule.fixedStartOfLife(TODAY, 60)));
    expect(startOfLife('ADAPTIVE', TODAY)).toMatchObject(asNote(schedule.adaptiveStartOfLife(TODAY)));
  });

  it('skip', () => {
    expect(afterSkip(TODAY)).toEqual(asNote(schedule.applySkip(asItem(fixed(1)), TODAY)));
  });
});

describe('sample notes', () => {
  // Play every past review again through the server's rules. A sample note
  // whose dates could not happen in the real app would be a false claim.
  it('have a history that the real rules would produce', () => {
    for (const note of sampleNotes(TODAY)) {
      const start =
        note.mode === 'ADAPTIVE'
          ? schedule.adaptiveStartOfLife(note.dateAdded)
          : schedule.fixedStartOfLife(note.dateAdded, note.finalIntervalDays);
      const end = note.reviews.reduce(
        (item, { date, grade }) => ({
          ...item,
          ...schedule.applyReview(item, date, item.mode === 'ADAPTIVE' ? grade : undefined),
        }),
        start,
      );
      expect(end.isComplete, note.text).toBe(note.isComplete ?? false);
      if (!note.isComplete) expect(dates.toDateString(end.nextReviewDate), note.text).toBe(note.nextReviewDate);
      if (note.mode === 'FIXED') expect(end.stage, note.text).toBe(note.stage);
      else expect(end.stability).toBeCloseTo(note.stability, 8);
    }
  });
});
