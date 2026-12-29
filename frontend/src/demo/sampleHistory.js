import { addDays, addMonths, isWeekend, monthOf } from '../dates';

// Sample numbers for the past days of the calendar. The calendar page says
// that they are samples.
export const MONTHS_BACK = 9;

// Two holidays without answers, in days before today.
const HOLIDAYS = [
  { from: 119, to: 129 },
  { from: 202, to: 206 },
];

// Random numbers from a fixed start, so every visit shows the same history.
function createRandom(seed) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
}

// { '2026-12-28': { remembered: 4, forgot: 1 }, ... }, the same facts per day
// that the API's review history will give.
export function sampleHistory(today) {
  const random = createRandom(7);
  const firstDay = addMonths(monthOf(today), -MONTHS_BACK);
  const history = {};
  let daysAgo = 1;
  for (let date = addDays(today, -1); date >= firstDay; date = addDays(date, -1)) {
    const weekend = isWeekend(date);
    const onHoliday = HOLIDAYS.some(({ from, to }) => daysAgo >= from && daysAgo <= to);
    if (!onHoliday && random() > (weekend ? 0.55 : 0.2)) {
      const answered = 1 + Math.floor(random() ** 1.6 * (weekend ? 6 : 12));
      const forgot = Math.round(answered * random() * 0.35);
      history[date] = { remembered: answered - forgot, forgot };
    }
    daysAgo += 1;
  }
  return history;
}

// The past reviews of the sample notes belong to the history too. A day must
// never show fewer answers than the notes themselves have.
export function withNoteReviews(history, notes) {
  const merged = { ...history };
  const fromNotes = {};
  for (const { date } of notes.flatMap((note) => note.reviews)) {
    fromNotes[date] = (fromNotes[date] ?? 0) + 1;
  }
  for (const [date, count] of Object.entries(fromNotes)) {
    const day = merged[date] ?? { remembered: 0, forgot: 0 };
    merged[date] = { ...day, remembered: Math.max(day.remembered, count) };
  }
  return merged;
}
