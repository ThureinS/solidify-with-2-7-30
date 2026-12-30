import { useState } from 'react';
import { problemText } from '../problemText';

// What every form does: check the fields, go to the first wrong one, send once,
// and say what went wrong.
//
// findError() returns { field, message } for a wrong field, or null. field is
// the name of the input. onSend(fields) sends the form; when it throws, the
// message of the error appears after problemStart.
export default function useForm({ findError, onSend, problemStart = '' }) {
  const [error, setError] = useState(null); // field is null when no field is wrong
  const [isBusy, setIsBusy] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    if (isBusy) return;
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
    } catch (err) {
      setError({ field: null, message: problemStart + problemText(err) });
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
