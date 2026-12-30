import Field from '../ui/Field';

export const MOST_LETTERS = 500;

// The two fields of a note, for "Add a note" and for "Edit". An old note can be
// longer than a new one may be, so "Edit" gives its own limit. form comes from
// useForm.
export default function NoteFields({
  text,
  question,
  onText,
  onQuestion,
  form,
  questionFirst = false,
  mostLetters = MOST_LETTERS,
}) {
  const textField = (
    <Field
      key="text"
      name="text"
      label="What did you learn?"
      example="Containers share the kernel of the host."
      isLong
      rows={3}
      maxLength={mostLetters}
      value={text}
      onText={onText}
      readOnly={form.isBusy} // while the note is saved, nothing new can be typed
      error={form.errorOf('text')}
    />
  );
  const questionField = (
    <Field
      key="question"
      name="question"
      label="The question it answers"
      example="What do containers share?"
      maxLength={200}
      autoComplete="off"
      autoFocus={questionFirst}
      value={question}
      onText={onQuestion}
      readOnly={form.isBusy}
      error={form.errorOf('question')}
    />
  );

  return questionFirst ? [questionField, textField] : [textField, questionField];
}
