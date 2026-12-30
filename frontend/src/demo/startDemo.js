import { startState } from '../review/reviewReducer';
import { sampleHistory, withNoteReviews } from './sampleHistory';
import { sampleNotes } from './sampleNotes';

// The demo lives in the page only: a refresh starts it again.
export function startDemo(today) {
  const notes = sampleNotes(today);
  return startState({
    today,
    notes,
    history: withNoteReviews(sampleHistory(today), notes),
    message: 'We ask you after 2, 7 and 30 days. Try these sample notes.',
  });
}
