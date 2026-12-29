import { problemText } from '../problemText';

// In place of something that could not be loaded.
export default function LoadProblem({ error, onTryAgain }) {
  return (
    <div className="load-problem">
      <p role="alert">{problemText(error)}</p>
      <button type="button" className="button" onClick={onTryAgain}>
        Try again
      </button>
    </div>
  );
}
