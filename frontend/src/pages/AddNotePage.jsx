import { useState } from 'react';
import NoteFields from '../components/NoteFields';
import ReadingPage from '../components/ReadingPage';
import { addDays, formatDate } from '../dates';
import { FIRST_GAP, LAST_GAP, SECOND_GAP } from '../review/schedule';
import { problemText } from '../problemText';

// The same card in the same place as on Today, with the three dates below it.
// The text stays in the fields until the note is saved.
export default function AddNotePage({ today, isDemo, onAdd }) {
  const [text, setText] = useState('');
  const [question, setQuestion] = useState('');
  const [error, setError] = useState(null);
  const [isBusy, setIsBusy] = useState(false);

  const dates = [
    { label: 'First', date: addDays(today, FIRST_GAP) },
    { label: 'Then', date: addDays(today, FIRST_GAP + SECOND_GAP) },
    { label: 'Last', date: addDays(today, FIRST_GAP + SECOND_GAP + LAST_GAP) },
  ];

  async function handleSubmit(event) {
    event.preventDefault();
    if (isBusy) return;
    const fields = event.target.elements;
    if (!text.trim()) {
      setError({ field: 'text', message: 'Write what you learned first.' });
      fields.text.focus();
      return;
    }
    if (!question.trim()) {
      setError({ field: 'question', message: 'Write a question too.' });
      fields.question.focus();
      return;
    }
    setIsBusy(true);
    try {
      await onAdd({ text: text.trim(), question: question.trim() });
      setText('');
      setQuestion('');
      setError(null);
      fields.text.focus();
    } catch (err) {
      setError({ field: null, message: `Not saved. ${problemText(err)}` });
    }
    setIsBusy(false);
  }

  return (
    <ReadingPage title="Add a note" className="add-page">
      <h1>Add a note</h1>
      <p className="lead">One thing you learned, and its question.</p>
      <div className="deck">
        <i className="under" />
        <i className="under" />
        <form className="card" onSubmit={handleSubmit} noValidate>
          <NoteFields
            text={text}
            question={question}
            onText={setText}
            onQuestion={setQuestion}
            error={error}
            isBusy={isBusy}
          />
          {error && !error.field && (
            <p className="error" role="alert">
              {error.message}
            </p>
          )}
          <button type="submit" className="button main" aria-disabled={isBusy}>
            {isBusy ? 'Saving…' : 'Add note'}
          </button>
        </form>
      </div>
      <ol className="ask-dates" aria-label="When we ask you, if you remember it each time">
        {dates.map(({ label, date }) => (
          <li key={label}>
            <small>{label}</small> {formatDate(date)}
          </li>
        ))}
      </ol>
      {isDemo && <p className="note">In the demo, a refresh removes it.</p>}
    </ReadingPage>
  );
}
