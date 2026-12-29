import { deleteItem, resetItem, restoreItem, reviewItem, skipItem, switchItemMode, undoItem } from '../api';
import { waitingNotes } from '../review/reviewReducer';

// Which request saves an action, and which one takes it back. The browser has
// already changed the page when these are sent. null: nothing to send.
export function serverCalls(state, action) {
  const nothing = { save: null, undo: null };
  const note = waitingNotes(state)[0];

  switch (action.type) {
    case 'remembered':
    case 'forgot':
    case 'skip': {
      // The second try on the same day is only practice in the browser.
      if (state.forgottenIds.includes(note.id)) return nothing;
      const undo = (token) => undoItem(token, note.id);
      if (action.type === 'skip') return { save: (token) => skipItem(token, note.id), undo };
      const grade = action.type === 'remembered' ? 'GOOD' : 'AGAIN';
      return { save: (token) => reviewItem(token, note.id, grade), undo };
    }
    case 'startOver':
      return {
        save: (token) =>
          action.mode ? switchItemMode(token, action.id, action.mode) : resetItem(token, action.id),
        undo: (token) => undoItem(token, action.id),
      };
    case 'delete':
      return {
        save: (token) => deleteItem(token, action.id),
        undo: (token) => restoreItem(token, action.id),
      };
    default:
      return null; // "show" or "pick": not an action that can be undone
  }
}
