import { useRef, useState } from 'react';
import { problemText } from '../problemText';

const AFTER_SENDING_MS = 500; // a second press in this time is a double click

// What every form does: check the fields, go to the first wrong one, send once,
// and say what went wrong.
//
// findError() returns { field, message } for a wrong field, or null. field is
// the name of the input. onSend(fields) sends the form; when it throws, the
// message of the error appears after problemStart. If the error has a field, the
// message stands at that field, as if findError had found it.
export default function useForm({ findError, onSend, problemStart = '' }) {
  const [error, setError] = useState(null); // field is null when no field is wrong
  const [isBusy, setIsBusy] = useState(false);
  const sentAt = useRef(-AFTER_SENDING_MS);

  async function onSubmit(event) {
    event.preventDefault();
    if (isBusy || performance.now() - sentAt.current < AFTER_SENDING_MS) return;
    const fields = event.currentTarget.elements;
    const found = findError();
    setError(found);
    if (found) {
      fields[found.field].focus();
      return;
    }
    setIsBusy(true);
    try {
      await onSend(fields);
      sentAt.current = performance.now();
    } catch (err) {
      setError({ field: err.field ?? null, message: problemStart + problemText(err) });
      if (err.field) fields[err.field].focus();
    }
    setIsBusy(false);
  }

  return {
    isBusy,
    hasError: error !== null,
    problem: error?.field === null ? error.message : '', // for <Problem>
    errorOf: (field) => (error?.field === field ? error.message : ''), // for <Field>
    formProps: { onSubmit, noValidate: true }, // noValidate: our messages, not the browser's
  };
}
