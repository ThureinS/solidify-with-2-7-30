import { useState } from 'react';
import { Link } from 'react-router-dom';
import { daysAgo, daysBetween, inDays } from '../dates';

// A long text gets smaller letters, so it does not fill the whole card.
const LONG_TEXT = 90;

function lastSeen(note, today) {
  const answered = note.reviews.filter((review) => review.result === 'REVIEWED');
  return answered.length > 0
    ? `Last answered ${daysAgo(daysBetween(answered.at(-1).date, today))}`
    : `Learned ${daysAgo(daysBetween(note.dateAdded, today))}`;
}

// The card has two sides. Front: the question. Back: the note and the two
// answers. An old note without a question has only the back.
export default function ReviewCard({
  note,
  today,
  isOpen,
  isSecondTry,
  waitingCount,
  typedAnswer,
  afterRemembered, // the note as it will be after "I remembered it"
  onShow,
  onRemembered,
  onForgot,
  onSkip,
  onPreview, // tells the page which button is under the pointer or focused
}) {
  const [draft, setDraft] = useState('');
  const showsBack = isOpen || !note.question;
  const mainText = showsBack ? note.text : note.question;

  function preview(action) {
    return {
      onPointerEnter: () => onPreview(action),
      onPointerLeave: () => onPreview(null),
      onFocus: () => onPreview(action),
      onBlur: () => onPreview(null),
    };
  }

  let introduction = lastSeen(note, today);
  if (isSecondTry) introduction = 'Try this one once more';
  if (isOpen) introduction = note.question;

  return (
    <div className={`card ${isOpen ? 'card-turned' : 'card-dealt'}`}>
      <div className="card-top">
        <p id="card-introduction">{introduction}</p>
        <span>{waitingCount} left</span>
      </div>

      {isOpen && typedAnswer && (
        <div className="typed-answer">
          <small>Your answer</small>
          {typedAnswer}
        </div>
      )}
      {isOpen && typedAnswer && <small>Your note</small>}
      <h2 id="card-text" className={mainText.length > LONG_TEXT ? 'long-text' : ''}>
        {mainText}
      </h2>
      {!note.question && (
        <p>
          No question yet.{' '}
          <Link to={`/notes/${note.id}`} state={{ isEditing: true }}>
            Write one
          </Link>
        </p>
      )}

      {showsBack ? (
        <div className="card-actions answers">
          <button
            type="button"
            className="button main remembered"
            data-focus="next"
            aria-describedby="card-introduction card-text"
            onClick={onRemembered}
            {...preview('remembered')}
          >
            Remembered
            <small>
              {afterRemembered.isComplete
                ? 'Last review'
                : `Again ${inDays(daysBetween(today, afterRemembered.nextReviewDate))}`}
            </small>
          </button>
          <button type="button" className="button forgot" onClick={onForgot} {...preview('forgot')}>
            Forgot
            <small>Again today</small>
          </button>
        </div>
      ) : (
        <form
          className="card-form"
          onSubmit={(event) => {
            event.preventDefault();
            onShow(draft.trim());
          }}
        >
          <input
            aria-label="Your answer"
            aria-describedby="card-text"
            placeholder="Your answer (optional)"
            autoComplete="off"
            maxLength={300}
            data-focus="answer"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
          <div className="card-actions">
            <button
              type="submit"
              className="button main"
              data-focus="next"
              aria-describedby="card-introduction card-text"
            >
              Show my note
            </button>
            <button type="button" className="button quiet" onClick={onSkip} {...preview('skip')}>
              {!isSecondTry && (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 6h16v14H4zM4 10.5h16M8.5 3v4M15.5 3v4M9 15.3h6M12.8 13l2.3 2.3-2.3 2.3" />
                </svg>
              )}
              {isSecondTry ? (
                'Enough for today'
              ) : (
                <span>
                  Skip <span className="skip-until">until tomorrow</span>
                </span>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
