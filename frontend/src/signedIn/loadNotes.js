import { getDueItems, getItem, getReviewHistory, getUpcomingDays, listItems } from '../api';
import { addMonths, monthOf, todayLocal } from '../dates';
import { NOTES_AT_ONCE, MONTHS_BACK } from '../pages/firstViews';
import { startState, withoutNotes } from '../review/reviewReducer';
import { LAST_GAP } from '../review/schedule';

const PREVIEW_LETTERS = 80; // the API cuts the text of a note in a list here

// A note as the pages want it. The API leaves out the fields that mean nothing
// for the mode of the note, and a list has only the start of the text.
export function toNote(item) {
  const isCut = item.preview?.length === PREVIEW_LETTERS;
  return {
    stage: 0,
    isComplete: false,
    finalIntervalDays: LAST_GAP,
    stability: null,
    difficulty: null,
    lastReviewDate: null,
    text: isCut ? `${item.preview}…` : item.preview,
    ...item,
  };
}

// The years of the calendar: often one, two when it goes back over New Year.
async function loadHistory(token, today) {
  const firstYear = Number(addMonths(monthOf(today), -MONTHS_BACK).slice(0, 4));
  const lastYear = Number(today.slice(0, 4));
  const years = firstYear === lastYear ? [lastYear] : [firstYear, lastYear];
  const answers = await Promise.all(years.map((year) => getReviewHistory(token, year)));
  return Object.fromEntries(
    answers
      .flatMap(({ days }) => days)
      .map((day) => [
        day.date,
        { answered: day.reviewCount, remembered: day.rememberedCount, forgot: day.forgotCount },
      ]),
  );
}

// Everything Today and Calendar need at the start. forgottenIds are the notes
// that this browser still has to ask once more today.
export async function loadStart(token, forgottenIds) {
  const today = todayLocal();
  const [dueItems, upcoming, finished, history, forgottenItems] = await Promise.all([
    getDueItems(token),
    getUpcomingDays(token),
    listItems(token, { status: 'archived', limit: 1 }),
    loadHistory(token, today),
    Promise.all(
      // Deleted on another device: then it is not asked again.
      forgottenIds.map((id) => getItem(token, id).catch((err) => (err.status === 404 ? null : Promise.reject(err)))),
    ),
  ]);

  const due = dueItems.map(toNote);
  const dueIds = due.map((note) => note.id);
  const forgotten = forgottenItems.filter((item) => item && !dueIds.includes(item.id)).map(toNote);
  const notes = [...due, ...forgotten];
  const everywhere = {
    coming: Object.fromEntries(upcoming.days.map(({ date, count }) => [date, count])),
    finished: finished.total,
  };
  return startState({
    today,
    notes,
    history,
    forgottenIds: forgotten.map((note) => note.id),
    elsewhere: withoutNotes(everywhere, notes, today),
  });
}

const STATUS = { active: 'active', finished: 'archived', all: 'all' };

// The search of the signed-in pages. The API gives pages of at most
// NOTES_AT_ONCE notes; after "Show more notes" the list needs several.
export async function findOnServer(token, { show, search, due, limit }) {
  const pageSize = Math.min(limit, NOTES_AT_ONCE);
  const pages = Array.from({ length: Math.ceil(limit / pageSize) }, (_, i) => i + 1);
  const answers = await Promise.all(
    pages.map((page) => listItems(token, { status: STATUS[show], q: search.trim(), due, page, limit: pageSize })),
  );
  return { notes: answers.flatMap(({ items }) => items.map(toNote)), total: answers[0].total };
}
