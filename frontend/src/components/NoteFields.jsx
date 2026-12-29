// The two fields of a note, for "Add a note" and for "Edit".
export default function NoteFields({ text, question, onText, onQuestion, error, questionFirst = false }) {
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
        maxLength={500}
        placeholder="Docker containers share the kernel of the host machine."
        value={text}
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
        onChange={(event) => onQuestion(event.target.value)}
        {...errorProps('question')}
      />
      {errorText('question')}
    </div>
  );

  return questionFirst ? [questionField, textField] : [textField, questionField];
}
