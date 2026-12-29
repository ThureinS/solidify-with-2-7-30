// What the last action did, with one button, mostly "Undo". It is always in the page, so a screen
// reader hears the text when it changes. Today has its own place for this.
export default function Toast({ message, button = 'Undo', onPress }) {
  return (
    <div className={`toast ${message ? 'toast-open' : ''}`}>
      <span role="status">{message}</span>
      {message && (
        <button type="button" className="button" onClick={onPress}>
          {button}
        </button>
      )}
    </div>
  );
}
