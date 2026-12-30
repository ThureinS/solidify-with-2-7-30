import { useState } from 'react';
import NoteFields from '../components/NoteFields';
import { formatDate } from '../dates';
import { askDates } from '../review/schedule';
import Button from '../ui/Button';
import Problem from '../ui/Problem';
import ReadingPage from '../ui/ReadingPage';
import useForm from '../ui/useForm';

// The same card in the same place as on Today, with the three dates below it.
// The text stays in the fields until the note is saved.
export default function AddNotePage({ today, isDemo, onAdd }) {
  const [text, setText] = useState('');
  const [question, setQuestion] = useState('');

  function findError() {
    if (!text.trim()) return { field: 'text', message: 'Write what you learned first.' };
    if (!question.trim()) return { field: 'question', message: 'Write a question too.' };
    return null;
  }

  async function send(fields) {
    await onAdd({ text: text.trim(), question: question.trim() });
    setText('');
    setQuestion('');
    fields.text.focus();
  }

  const form = useForm({ findError, onSend: send, problemStart: 'Not saved. ' });
  const [first, second, last] = askDates(today);

  return (
    <ReadingPage title="Add a note" lead="One thing you learned, and its question." className="add-page">
      <div className="deck">
        <i className="under" />
        <i className="under" />
        <form className="card" {...form.formProps}>
          <NoteFields text={text} question={question} onText={setText} onQuestion={setQuestion} form={form} />
          <Problem text={form.problem} />
          <Button type="submit" kind="main" isBusy={form.isBusy}>
            {form.isBusy ? 'Saving…' : 'Add note'}
          </Button>
        </form>
      </div>
      <ol className="ask-dates" aria-label="When we ask you, if you remember it each time">
        <li>
          <small>First</small> {formatDate(first)}
        </li>
        <li>
          <small>Then</small> {formatDate(second)}
        </li>
        <li>
          <small>Last</small> {formatDate(last)}
        </li>
      </ol>
      {isDemo && <p className="note">In the demo, a refresh removes it.</p>}
    </ReadingPage>
  );
}
