import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getItem } from '../api';
import LoadProblem from '../ui/LoadProblem';
import ReadingPage from '../ui/ReadingPage';
import NotePage from '../pages/NotePage';
import { toNote } from './loadNotes';

// The page of one note. Only the notes of today are in the browser from the
// start, so another note is loaded first. loadCount: after everything was
// loaded again, this note may be missing again.
export default function OwnNotePage({ token, loadCount, state, dispatch, onAction, onEdit }) {
  const { id } = useParams();
  const note = state.notes.find((candidate) => candidate.id === id);
  const isHere = Boolean(note);
  const lastSeen = useRef(null); // the note as it was before everything was loaded again
  const [askedFor, setAskedFor] = useState(isHere ? `${id} ${loadCount}` : null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const wanted = `${id} ${loadCount}`;
  const mustLoad = !isHere && askedFor !== wanted;

  useEffect(() => {
    if (!mustLoad) return undefined;
    let isCurrent = true;
    getItem(token, id)
      .then((item) => {
        if (isCurrent) dispatch({ type: 'loadNote', note: toNote(item) });
      })
      .catch((err) => {
        // 404: NotePage says that the note is gone.
        if (isCurrent && err.status !== 404) throw err;
      })
      .then(() => isCurrent && setAskedFor(wanted))
      .catch((err) => isCurrent && setError(err));
    return () => {
      isCurrent = false;
    };
  }, [mustLoad, wanted, attempt, token, id, dispatch]);

  // Once it was here, a missing note was deleted. Do not ask for it again.
  useEffect(() => {
    if (note) lastSeen.current = note;
    if (isHere) setAskedFor(wanted);
  }, [note, isHere, wanted]);

  // While it loads again, the page stays: someone may be writing in the form.
  if (mustLoad && !error && lastSeen.current) {
    const before = { ...state, notes: [...state.notes, lastSeen.current] };
    const wait = () => {}; // no action before the note is back
    return <NotePage state={before} onAction={wait} onEdit={onEdit} />;
  }
  if (mustLoad) {
    return (
      <ReadingPage title="Note" hasHeading={false}>
        {error ? (
          <LoadProblem
            error={error}
            onTryAgain={() => {
              setError(null);
              setAttempt(attempt + 1);
            }}
          />
        ) : (
          <p role="status">Loading…</p>
        )}
      </ReadingPage>
    );
  }
  return <NotePage state={state} onAction={onAction} onEdit={onEdit} />;
}
