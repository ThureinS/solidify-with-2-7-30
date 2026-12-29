import { monthOf } from '../dates';

// What All notes and Calendar show at the start. DemoApp keeps the views, so
// the search and the picked day are still there after "back".
export const NOTES_AT_ONCE = 40;

export const FIRST_LIST_VIEW = { search: '', show: 'active', limit: NOTES_AT_ONCE };

export function firstCalendarView(today) {
  return { month: monthOf(today), day: today };
}
