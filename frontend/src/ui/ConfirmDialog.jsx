import { useLayoutEffect, useRef } from 'react';
import Button from './Button';

// A question before something that "undo" cannot take back completely. The
// browser's own <dialog> keeps the focus inside and closes on Escape.
export default function ConfirmDialog({ title, text, button, onConfirm, onClose }) {
  const dialog = useRef(null);
  const cancelButton = useRef(null);

  // useLayoutEffect: it closes the dialog while it is still in the page, and
  // only then the browser gives the focus back to the button that opened it.
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    cancelButton.current.focus(); // so a quick Enter changes nothing
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className="sheet confirm" aria-labelledby="confirm-title" onCancel={onClose}>
      <h2 id="confirm-title">{title}</h2>
      <p>{text}</p>
      <div className="actions">
        <Button kind="main" onClick={onConfirm}>
          {button}
        </Button>
        <Button ref={cancelButton} onClick={onClose}>
          Cancel
        </Button>
      </div>
    </dialog>
  );
}
