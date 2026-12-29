import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import LoadProblem from '../components/LoadProblem';
import ReadingPage from '../components/ReadingPage';
import useFoundNotes from '../components/useFoundNotes';
import { addDays, plural } from '../dates';
import { noteStatus } from '../notes';
import { activeCount, finishedCount } from '../review/reviewReducer';
import { FIRST_LIST_VIEW, NOTES_AT_ONCE } from './firstViews';

const FIXED_GAPS = [2, 7, 30];

const FILTERS = [
  { show: 'active', label: 'Active' },
  { show: 'finished', label: 'Finished' },
  { show: 'all', label: 'All' },
];

const GROUPS = ['Today', 'In the next 7 days', 'Later', 'Finished'];

function groupOf(note, today) {
  if (note.isComplete) return 'Finished';
  if (note.nextReviewDate <= today) return 'Today';
  return note.nextReviewDate <= addDays(today, 7) ? 'In the next 7 days' : 'Later';
}

// Three small boxes, 2 7 30: how far the note is.
function Progress({ note }) {
  if (note.mode === 'ADAPTIVE') return <span>Adaptive dates</span>;
  const done = note.isComplete ? FIXED_GAPS.length : note.stage;
  const label = note.isComplete ? 'All three reviews done' : `${done} of 3 reviews done`;
  return (
    <span className="progress" role="img" aria-label={label}>
      {[2, 7, note.finalIntervalDays].map((days, i) => (
        <i key={i} className={i < done ? 'progress-done' : i === done ? 'progress-next' : ''}>
          {days}
        </i>
      ))}
    </span>
  );
}

function NoteRow({ note, today }) {
  return (
    <li>
      <Link to={`/notes/${note.id}`}>
        <span className="row-text">
          <b>{note.question || note.text}</b>
          <small>{note.question ? note.text : 'No question yet'}</small>
        </span>
        <Progress note={note} />
        <span>{noteStatus(note, today)}</span>
      </Link>
    </li>
  );
}

// The groups of the notes in the list. While there are more notes to show, the
// last group may go on, so its number is not known yet.
function groupNotes(notes, today, hasMore) {
  const groups = GROUPS.map((name) => ({ name, notes: notes.filter((note) => groupOf(note, today) === name) })).filter(
    (group) => group.notes.length > 0,
  );
  return groups.map((group, i) => {
    const isWhole = !hasMore || i < groups.length - 1;
    return { ...group, count: isWhole ? group.notes.length : null };
  });
}

// view is kept by the parent, so the search is still there after "back".
export default function AllNotesPage({ state, isDemo, view, onView, notesSource }) {
  const { today } = state;
  const list = useRef(null);
  const searchField = useRef(null);
  const focusRow = useRef(null); // the first new row after "Show more notes"

  const { found, lastFound, error, tryAgain } = useFoundNotes(view, notesSource);
  const notes = lastFound?.notes ?? [];
  const total = lastFound?.total ?? 0;
  const hasMore = total > notes.length;
  const active = activeCount(state);
  const finished = finishedCount(state);
  const counts = { active, finished, all: active + finished };

  useEffect(() => {
    if (focusRow.current === null || notes.length <= focusRow.current) return;
    list.current.querySelectorAll('.note-rows a')[focusRow.current].focus();
    focusRow.current = null;
  }, [notes.length]);

  function change(changes) {
    focusRow.current = null;
    onView({ ...view, limit: NOTES_AT_ONCE, ...changes });
  }

  function showMore() {
    onView({ ...view, limit: view.limit + NOTES_AT_ONCE });
    focusRow.current = notes.length;
  }

  function clearSearch() {
    onView({ ...FIRST_LIST_VIEW, show: 'all' });
    searchField.current.focus();
  }

  return (
    <ReadingPage title="All notes">
      <h1>All notes</h1>
      {isDemo && <p className="lead">Sample notes. A refresh resets them.</p>}
      <div className="list-tools">
        <Link to="/notes/new" className="button main">
          Add a note
        </Link>
        <input
          ref={searchField}
          type="search"
          aria-label="Search notes"
          placeholder="Search notes"
          maxLength={200}
          value={view.search}
          onChange={(event) => change({ search: event.target.value })}
        />
      </div>
      <div className="filter" role="group" aria-label="Show">
        {FILTERS.map(({ show, label }) => (
          <button
            key={show}
            type="button"
            className="button"
            aria-pressed={view.show === show}
            onClick={() => change({ show })}
          >
            {label} {counts[show]}
          </button>
        ))}
      </div>

      <div ref={list} aria-busy={!found}>
        <p className="visually-hidden" role="status">
          {found && view.search.trim() && `${plural(total, 'note')} found`}
        </p>
        {error && <LoadProblem error={error} onTryAgain={tryAgain} />}
        {!lastFound && !error && <p>Loading…</p>}
        {found?.total === 0 && (
          <div className="no-match">
            <p>{view.search.trim() ? 'No note matches.' : 'No notes here.'}</p>
            {view.search.trim() && (
              <button type="button" className="button" onClick={clearSearch}>
                Clear search
              </button>
            )}
          </div>
        )}
        {groupNotes(notes, today, hasMore).map((group) => (
          <section key={group.name}>
            <h2 className="group-title">
              {group.name} <span>{group.count}</span>
            </h2>
            <ul className="note-rows">
              {group.notes.map((note) => (
                <NoteRow key={note.id} note={note} today={today} />
              ))}
            </ul>
          </section>
        ))}
        {hasMore && (
          <button type="button" className="button more" onClick={showMore}>
            Show more notes
          </button>
        )}
      </div>
    </ReadingPage>
  );
}
