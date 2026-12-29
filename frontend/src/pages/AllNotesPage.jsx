import { useRef } from 'react';
import { flushSync } from 'react-dom';
import { Link } from 'react-router-dom';
import ReadingPage from '../components/ReadingPage';
import { addDays, plural } from '../dates';
import { noteStatus } from '../notes';
import { FIRST_LIST_VIEW, NOTES_AT_ONCE } from './firstViews';

const FIXED_GAPS = [2, 7, 30];

const FILTERS = [
  { show: 'active', label: 'Active', test: (note) => !note.isComplete },
  { show: 'finished', label: 'Finished', test: (note) => note.isComplete },
  { show: 'all', label: 'All', test: () => true },
];

const GROUPS = ['Today', 'In the next 7 days', 'Later', 'Finished'];

function groupOf(note, today) {
  if (note.isComplete) return 'Finished';
  if (note.nextReviewDate <= today) return 'Today';
  return note.nextReviewDate <= addDays(today, 7) ? 'In the next 7 days' : 'Later';
}

// Finished notes last, the others by their next date.
function byNextDate(a, b) {
  if (a.isComplete !== b.isComplete) return a.isComplete ? 1 : -1;
  return a.nextReviewDate.localeCompare(b.nextReviewDate);
}

function matches(note, search) {
  return `${note.question ?? ''} ${note.text}`.toLowerCase().includes(search.trim().toLowerCase());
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

// view is kept by the parent, so the search is still there after "back".
export default function AllNotesPage({ notes, today, view, onView }) {
  const list = useRef(null);
  const searchField = useRef(null);
  const filter = FILTERS.find(({ show }) => show === view.show);
  const found = notes.filter((note) => filter.test(note) && matches(note, view.search)).sort(byNextDate);
  const visible = found.slice(0, view.limit);

  function showMore() {
    // flushSync draws the new rows at once, so the first of them can get the focus.
    flushSync(() => onView({ ...view, limit: view.limit + NOTES_AT_ONCE }));
    list.current.querySelectorAll('.note-rows a')[view.limit]?.focus();
  }

  function clearSearch() {
    onView({ ...FIRST_LIST_VIEW, show: 'all' });
    searchField.current.focus();
  }

  return (
    <ReadingPage title="All notes">
      <h1>All notes</h1>
      <p className="lead">These are sample notes. Change them as you like: a refresh brings them back.</p>
      <div className="list-tools">
        <Link to="/notes/new" className="button main">
          Add a note
        </Link>
        <input
          ref={searchField}
          type="search"
          aria-label="Search notes"
          placeholder="Search notes"
          value={view.search}
          onChange={(event) => onView({ ...view, search: event.target.value, limit: NOTES_AT_ONCE })}
        />
      </div>
      <div className="filter" role="group" aria-label="Show">
        {FILTERS.map(({ show, label, test }) => (
          <button
            key={show}
            type="button"
            className="button"
            aria-pressed={view.show === show}
            onClick={() => onView({ ...view, show, limit: NOTES_AT_ONCE })}
          >
            {label} {notes.filter(test).length}
          </button>
        ))}
      </div>

      <div ref={list}>
        <p className="visually-hidden" role="status">
          {view.search.trim() && `${plural(found.length, 'note')} found`}
        </p>
        {found.length === 0 && (
          <div className="no-match">
            <p>No note matches.</p>
            <button type="button" className="button" onClick={clearSearch}>
              Clear search
            </button>
          </div>
        )}
        {GROUPS.map((group) => {
          const inGroup = (note) => groupOf(note, today) === group;
          const rows = visible.filter(inGroup);
          return (
            rows.length > 0 && (
              <section key={group}>
                <h2 className="group-title">
                  {group} <span>{found.filter(inGroup).length}</span>
                </h2>
                <ul className="note-rows">
                  {rows.map((note) => (
                    <NoteRow key={note.id} note={note} today={today} />
                  ))}
                </ul>
              </section>
            )
          );
        })}
        {found.length > view.limit && (
          <button type="button" className="button more" onClick={showMore}>
            Show more notes
          </button>
        )}
      </div>
    </ReadingPage>
  );
}
