import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import NoteFields, { MOST_LETTERS } from '../components/NoteFields';
import ReadingPage from '../components/ReadingPage';
import { formatDateOrToday } from '../dates';
import { isDue, isLongText } from '../notes';
import { problemText } from '../problemText';
import MemoryCurve from '../components/MemoryCurve';

const answersOf = (note) => note.reviews.filter((review) => review.result === 'REVIEWED');

// An old answer has no grade. It says only that the note was answered.
function resultOf({ grade }) {
  if (!grade) return 'Answered';
  return grade === 'AGAIN' ? 'Forgot' : 'Remembered';
}

// The life of the note in days: learned, every answer, the next question.
function NoteDays({ note, today }) {
  const answered = answersOf(note).map((review) => review.date);
  const next = isDue(note, today) ? today : note.nextReviewDate;
  const days = [...new Set([note.dateAdded, ...answered, ...(note.isComplete ? [] : [next])])];
  return (
    <ol className="note-days" aria-label="The days of this note">
      {days.map((date, i) => (
        <li key={date} className={date === today ? 'note-day-today' : ''}>
          {i === 0 && 'Learned '}
          {formatDateOrToday(date, today)}
        </li>
      ))}
    </ol>
  );
}

function EditNote({ note, onSave, onCancel }) {
  const [question, setQuestion] = useState(note.question ?? '');
  const [text, setText] = useState(note.text);
  const [error, setError] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    if (isBusy) return;
    if (!text.trim()) {
      setError({ field: 'text', message: 'Write what you learned first.' });
      event.target.elements.text.focus();
      return;
    }
    setIsBusy(true);
    try {
      await onSave({ question: question.trim() || null, text: text.trim() });
    } catch (err) {
      setError({ field: null, message: `Not saved. ${problemText(err)}` });
      setIsBusy(false);
    }
  }

  return (
    <form className="sheet edit-note" onSubmit={handleSubmit} noValidate>
      <NoteFields
        questionFirst
        question={question}
        text={text}
        onQuestion={setQuestion}
        onText={setText}
        error={error}
        isBusy={isBusy}
        mostLetters={Math.max(MOST_LETTERS, note.text.length)}
      />
      {error && !error.field && (
        <p className="error" role="alert">
          {error.message}
        </p>
      )}
      <div className="actions">
        <button type="submit" className="button main" aria-disabled={isBusy}>
          {isBusy ? 'Saving…' : 'Save'}
        </button>
        <button type="button" className="button" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function NoteIsGone({ isDemo }) {
  return (
    <ReadingPage title="This note is gone">
      <h1>This note is gone</h1>
      <p>{isDemo ? 'It was deleted, or the demo restarted.' : 'It was deleted.'}</p>
      <div>
        <Link to="/notes" className="button main">
          All notes
        </Link>
      </div>
    </ReadingPage>
  );
}

// onAction is for what happens at once, onEdit waits until the text is saved.
export default function NotePage({ state, isDemo, onAction, onEdit }) {
  const { notes, today } = state;
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const editButton = useRef(null);
  // The card on Today links here with "Write one" and opens the form at once.
  const [isEditing, setIsEditing] = useState(Boolean(location.state?.isEditing));

  const note = notes.find((candidate) => candidate.id === id);
  if (!note) return <NoteIsGone isDemo={isDemo} />;

  const otherMode = note.mode === 'ADAPTIVE' ? 'FIXED' : 'ADAPTIVE';
  const answers = answersOf(note).reverse();

  function closeForm() {
    // flushSync draws the page without the form, so the button exists again.
    flushSync(() => setIsEditing(false));
    editButton.current.focus();
  }

  function answerNow() {
    onAction({ type: 'pick', id });
    navigate('/');
  }

  return (
    <ReadingPage title={note.question || note.text}>
      {/* The note stands in a red pocket, like the cards on Today. The tab of
          the pocket goes back to the box with all notes. */}
      <div className="folder">
        <Link to="/notes" className="folder-tab">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19 12H5M11 6l-6 6 6 6" />
          </svg>
          All notes
        </Link>
        {isEditing ? (
          <>
            <h1 className="visually-hidden">Edit this note</h1>
            <EditNote
              note={note}
              onSave={async (changes) => {
                await onEdit(id, changes);
                closeForm();
              }}
              onCancel={closeForm}
            />
          </>
        ) : (
          <div className="sheet note-sheet">
            <h1 className={isLongText(note.question || note.text) ? 'long-text' : ''}>{note.question || note.text}</h1>
            {note.question && <p className="lead">{note.text}</p>}
          </div>
        )}

        <NoteDays note={note} today={today} />
      </div>

      <div className="actions">
        {isDue(note, today) && (
          <button type="button" className="button main" onClick={answerNow}>
            Answer it now
          </button>
        )}
        {!isEditing && (
          <button type="button" className="button" ref={editButton} onClick={() => setIsEditing(true)}>
            {note.question ? 'Edit' : 'Write a question'}
          </button>
        )}
        <button type="button" className="button" onClick={() => onAction({ type: 'startOver', id })}>
          Start over
        </button>
        <button type="button" className="button" onClick={() => onAction({ type: 'startOver', id, mode: otherMode })}>
          {otherMode === 'ADAPTIVE' ? 'Use adaptive dates' : 'Use 2, 7, 30 days'}
        </button>
        <button type="button" className="button" onClick={() => onAction({ type: 'delete', id })}>
          Delete
        </button>
      </div>

      {note.stability !== null && note.mode === 'ADAPTIVE' && <MemoryCurve note={note} today={today} />}

      {answers.length > 0 && (
        <section>
          <h2>Your answers</h2>
          <ol className="answer-log">
            {answers.map((review, i) => (
              <li key={i}>
                <b>{formatDateOrToday(review.date, today)}</b> {resultOf(review)}
              </li>
            ))}
          </ol>
        </section>
      )}
    </ReadingPage>
  );
}
