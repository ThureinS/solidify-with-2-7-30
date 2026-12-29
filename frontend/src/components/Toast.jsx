// What the last action did, with "undo". It is always in the page, so a screen
// reader hears the text when it changes. Today has its own place for this.
export default function Toast({ message, onUndo }) {
  return (
    <div className={`toast ${message ? 'toast-open' : ''}`}>
      <span role="status">{message}</span>
      {message && (
        <button type="button" className="button" onClick={onUndo}>
          Undo
        </button>
      )}
    </div>
  );
}
