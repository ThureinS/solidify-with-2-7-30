import { useState } from 'react';
import NoteFields from '../components/NoteFields';
import ReadingPage from '../components/ReadingPage';
import { addDays, formatDate } from '../dates';
import { FIRST_GAP, LAST_GAP, SECOND_GAP } from '../demo/schedule';

// The same card in the same place as on Today, with the three dates below it.
export default function AddNotePage({ today, dispatch }) {
  const [text, setText] = useState('');
  const [question, setQuestion] = useState('');
  const [error, setError] = useState(null);

  const dates = [
    { label: 'First', date: addDays(today, FIRST_GAP) },
    { label: 'Then', date: addDays(today, FIRST_GAP + SECOND_GAP) },
    { label: 'Last', date: addDays(today, FIRST_GAP + SECOND_GAP + LAST_GAP) },
  ];

  function handleSubmit(event) {
    event.preventDefault();
    const fields = event.target.elements;
    if (!text.trim()) {
      setError({ field: 'text', message: 'Write what you learned first.' });
      fields.text.focus();
      return;
    }
    if (!question.trim()) {
      setError({ field: 'question', message: 'Write a question, so we have something to ask you.' });
      fields.question.focus();
      return;
    }
    dispatch({ type: 'add', text: text.trim(), question: question.trim() });
    setText('');
    setQuestion('');
    setError(null);
    fields.text.focus();
  }

  return (
    <ReadingPage title="Add a note" className="add-page">
      <h1>Add a note</h1>
      <p className="lead">Write one thing you learned and the question it answers.</p>
      <div className="deck">
        <i className="under" />
        <i className="under" />
        <form className="card" onSubmit={handleSubmit} noValidate>
          <NoteFields text={text} question={question} onText={setText} onQuestion={setQuestion} error={error} />
          <button type="submit" className="button main">
            Add note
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
      <p className="note">In this demo a note stays until you refresh the page.</p>
    </ReadingPage>
  );
}
