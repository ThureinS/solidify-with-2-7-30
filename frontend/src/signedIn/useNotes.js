import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { createItem, deleteItem, updateItem } from '../api';
import { todayLocal } from '../dates';
import { problemText } from '../problemText';
import { reviewReducer } from '../review/reviewReducer';
import { readForgotten, saveForgotten } from './forgottenToday';
import { findOnServer, loadStart, toNote } from './loadNotes';
import { serverCalls } from './serverCalls';

// The notes of a signed-in person. An answer changes the page at once, with the
// same rules as the demo, and the request goes out behind it. The requests go
// one after the other, so "undo" can never arrive before the answer it undoes.
// If one fails, the page says so and loads again what the server really has.
export default function useNotes(token, userId) {
  const [state, dispatch] = useReducer(reviewReducer, null);
  const [loadError, setLoadError] = useState(null);
  const [problem, setProblem] = useState(''); // an action that was not saved
  const [loadCount, setLoadCount] = useState(0);

  const tokenNow = useRef(token); // a request that waited must use the newest token
  useEffect(() => {
    tokenNow.current = token;
  }, [token]);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const start = await loadStart(tokenNow.current, readForgotten(userId, todayLocal()));
      dispatch({ type: 'start', state: start });
      setLoadCount((count) => count + 1);
    } catch (err) {
      setLoadError(err);
    }
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  // A tab that stayed open over night has the notes of yesterday.
  const today = state?.today;
  useEffect(() => {
    function checkDay() {
      if (document.visibilityState === 'visible' && today && today !== todayLocal()) load();
    }
    document.addEventListener('visibilitychange', checkDay);
    return () => document.removeEventListener('visibilitychange', checkDay);
  }, [today, load]);

  const forgottenIds = state?.forgottenIds;
  useEffect(() => {
    if (forgottenIds) saveForgotten(userId, today, forgottenIds);
  }, [userId, today, forgottenIds]);

  // --- Requests, one after the other ---

  const queue = useRef(Promise.resolve());
  const waitingCount = useRef(0);
  const failed = useRef(false);
  const undoCall = useRef(null); // takes back the last action

  function send(call) {
    waitingCount.current += 1;
    queue.current = queue.current.then(async () => {
      try {
        // After a failure the page and the server differ. Send nothing more
        // until the page is loaded again.
        if (!failed.current) {
          const item = await call(tokenNow.current);
          // With more requests waiting, this answer is already old.
          if (item && waitingCount.current === 1) dispatch({ type: 'saved', note: toNote(item) });
        }
      } catch (err) {
        failed.current = true;
        setProblem(`Not saved. ${problemText(err)}`);
      }
      waitingCount.current -= 1;
      if (failed.current && waitingCount.current === 0) {
        await load();
        failed.current = false;
      }
    });
  }

  function act(action) {
    // After midnight "today" is another day: show that first.
    if (state.today !== todayLocal()) {
      load();
      return;
    }
    if (action.type === 'undo') {
      if (state.before && undoCall.current) send(undoCall.current);
      undoCall.current = null;
    } else {
      const calls = serverCalls(state, action);
      if (calls) undoCall.current = calls.undo;
      if (calls?.save) send(calls.save);
    }
    setProblem('');
    dispatch(action);
  }

  // The text a person wrote must not get lost, so these two wait for the server
  // before the page changes. They throw when it did not work.
  async function addNote({ text, question }) {
    const item = await createItem(tokenNow.current, { text, question });
    undoCall.current = (now) => deleteItem(now, item.id);
    dispatch({ type: 'add', note: toNote(item) });
  }

  async function editNote(id, changes) {
    const { text, question } = state.notes.find((note) => note.id === id);
    await updateItem(tokenNow.current, id, changes);
    undoCall.current = (now) => updateItem(now, id, { text, question });
    dispatch({ type: 'edit', id, ...changes });
  }

  // For useFoundNotes. Every answer is kept, so "back" shows the list at once.
  const notesSource = useMemo(() => {
    const answers = new Map();
    return {
      known: (query) => answers.get(JSON.stringify(query)) ?? null,
      ask: async (query) => {
        await queue.current;
        const found = await findOnServer(tokenNow.current, query);
        answers.set(JSON.stringify(query), found);
        return found;
      },
    };
  }, []);

  return {
    state,
    dispatch,
    load,
    loadError,
    loadCount,
    problem,
    closeProblem: () => setProblem(''),
    act,
    addNote,
    editNote,
    notesSource,
  };
}
