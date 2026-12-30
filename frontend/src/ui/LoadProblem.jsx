import { problemText } from '../problemText';
import Button from './Button';

// In place of something that could not be loaded.
export default function LoadProblem({ error, onTryAgain }) {
  return (
    <div className="load-problem">
      <p role="alert">{problemText(error)}</p>
      <Button onClick={onTryAgain}>
        Try again
      </Button>
    </div>
  );
}
