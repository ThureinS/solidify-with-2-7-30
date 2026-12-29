export const MOST_LETTERS = 500;

// The two fields of a note, for "Add a note" and for "Edit". An old note can be
// longer than a new one may be, so "Edit" gives its own limit.
export default function NoteFields({
  text,
  question,
  onText,
  onQuestion,
  error,
  questionFirst = false,
  mostLetters = MOST_LETTERS,
  isBusy = false, // while the note is saved, nothing new can be typed
}) {
  function errorProps(field) {
    return error?.field === field ? { 'aria-invalid': true, 'aria-describedby': 'note-error' } : {};
  }
  const errorText = (field) =>
    error?.field === field && (
      <p id="note-error" className="error" role="alert">
        {error.message}
      </p>
    );

  const textField = (
    <div className="field" key="text">
      <label htmlFor="note-text">What did you learn?</label>
      <textarea
        id="note-text"
        name="text"
        rows={3}
        maxLength={mostLetters}
        placeholder="Docker containers share the kernel of the host machine."
        value={text}
        readOnly={isBusy}
        onChange={(event) => onText(event.target.value)}
        {...errorProps('text')}
      />
      {errorText('text')}
    </div>
  );
  const questionField = (
    <div className="field" key="question">
      <label htmlFor="note-question">Which question does it answer?</label>
      <input
        id="note-question"
        name="question"
        maxLength={200}
        autoComplete="off"
        autoFocus={questionFirst}
        placeholder="What do Docker containers share with the machine?"
        value={question}
        readOnly={isBusy}
        onChange={(event) => onQuestion(event.target.value)}
        {...errorProps('question')}
      />
      {errorText('question')}
    </div>
  );

  return questionFirst ? [questionField, textField] : [textField, questionField];
}
