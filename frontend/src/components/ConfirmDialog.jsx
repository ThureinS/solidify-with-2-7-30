import { useEffect, useRef } from 'react';

// A question before something that "undo" cannot take back completely. The
// browser's own <dialog> keeps the focus inside and closes on Escape.
export default function ConfirmDialog({ title, text, button, onConfirm, onClose }) {
  const dialog = useRef(null);
  const cancelButton = useRef(null);

  useEffect(() => {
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
        <button type="button" className="button main" onClick={onConfirm}>
          {button}
        </button>
        <button type="button" ref={cancelButton} className="button" onClick={onClose}>
          Cancel
        </button>
      </div>
    </dialog>
  );
}
