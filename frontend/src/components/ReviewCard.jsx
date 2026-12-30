import { useState } from 'react';
import { Link } from 'react-router-dom';
import { daysAgo, daysBetween, inDays } from '../dates';
import { isLongText } from '../notes';
import Button from '../ui/Button';
import Field from '../ui/Field';
import Icon from '../ui/Icon';

// A new card, or its other side, takes no press in the first moment. Otherwise
// the second half of a double click would answer a note nobody has read.
const FIRST_MOMENT_MS = 400;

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
  const [shownAt] = useState(() => performance.now());
  const showsBack = isOpen || !note.question;
  const mainText = showsBack ? note.text : note.question;

  function press(onPress) {
    if (performance.now() - shownAt > FIRST_MOMENT_MS) onPress();
  }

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
      <h2 id="card-text" className={isLongText(mainText) ? 'long-text' : ''}>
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
          <Button
            kind="main"
            className="remembered"
            data-focus="next"
            aria-describedby="card-introduction card-text"
            onClick={() => press(onRemembered)}
            {...preview('remembered')}
          >
            Remembered
            <small>
              {afterRemembered.isComplete
                ? 'Last review'
                : `Again ${inDays(daysBetween(today, afterRemembered.nextReviewDate))}`}
            </small>
          </Button>
          <Button className="forgot" onClick={() => press(onForgot)} {...preview('forgot')}>
            Forgot
            <small>Again today</small>
          </Button>
        </div>
      ) : (
        <form
          className="card-form"
          onSubmit={(event) => {
            event.preventDefault();
            press(() => onShow(draft.trim()));
          }}
        >
          <Field
            label="Your answer (optional)"
            aria-describedby="card-text"
            autoComplete="off"
            maxLength={300}
            data-focus="answer"
            value={draft}
            onText={setDraft}
          />
          <div className="card-actions">
            <Button
              type="submit"
              kind="main"
              data-focus="next"
              aria-describedby="card-introduction card-text"
            >
              Show my note
            </Button>
            <Button kind="quiet" onClick={() => press(onSkip)} {...preview('skip')}>
              {!isSecondTry && <Icon name="tomorrow" />}
              {isSecondTry ? (
                'Enough for today'
              ) : (
                <span>
                  Skip <span className="skip-until">until tomorrow</span>
                </span>
              )}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
