import { useEffect, useState } from 'react';

const TYPING_PAUSE_MS = 250;

// The notes that match a query (null: ask nothing). notesSource has:
//   known(query)  the answer that is there at once: { notes, total }, or null
//   ask(query)    a promise with a fresh answer from the API; the demo has none
// found is the answer to this query, or null while it is on its way.
// lastFound is the newest answer there is, so a list stays while you type.
export default function useFoundNotes(query, notesSource) {
  const key = JSON.stringify(query);
  const { ask } = notesSource;
  const [answer, setAnswer] = useState(null); // { key, found }
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const asked = JSON.parse(key);
    if (!asked || !ask) return undefined;
    let isCurrent = true;
    async function load() {
      try {
        const found = await ask(asked);
        if (!isCurrent) return;
        setAnswer({ key, found });
        setError(null);
      } catch (err) {
        if (isCurrent) setError(err);
      }
    }
    // While someone types, wait until the word is finished.
    const timer = setTimeout(load, asked.search ? TYPING_PAUSE_MS : 0);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [key, ask, attempt]);

  const found = answer?.key === key ? answer.found : query && notesSource.known(query);
  return {
    found,
    lastFound: found ?? answer?.found ?? null,
    error,
    tryAgain: () => setAttempt((count) => count + 1),
  };
}
