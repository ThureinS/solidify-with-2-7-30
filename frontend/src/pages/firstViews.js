import { monthOf } from '../dates';

// The calendar shows twelve months: nine back, this one, two ahead.
export const MONTHS_BACK = 9;
export const MONTHS_AHEAD = 2;

// What All notes and Calendar show at the start. The app keeps the views, so
// the search and the picked day are still there after "back".
export const NOTES_AT_ONCE = 40;

export const FIRST_LIST_VIEW = { search: '', show: 'active', limit: NOTES_AT_ONCE };

export function firstCalendarView(today) {
  return { month: monthOf(today), day: today };
}
