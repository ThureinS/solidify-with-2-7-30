import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { addDays, daysBetween, inDays, plural } from '../dates';
import { activeCount, answersOn, comingDays, finishedCount, waitingNotes } from '../review/reviewReducer';
import { afterReview } from '../review/schedule';
import Pockets from '../components/Pockets';
import ReviewCard from '../components/ReviewCard';

function NoNotesYet() {
  return (
    <div className="done">
      <h1>Add your first note</h1>
      <p>We ask you about it after 2, 7 and 30 days.</p>
      <Link to="/notes/new" className="button main" data-focus="next">
        Add a note
      </Link>
    </div>
  );
}

// onRestart is only there in the demo.
function DoneForToday({ coming, today, answeredCount, onRestart }) {
  const nextDate = Object.keys(coming).sort()[0];

  return (
    <div className="done">
      <h1>Done for today</h1>
      <p>
        {answeredCount > 0 && `${plural(answeredCount, 'note')} answered. `}
        {nextDate && `More ${inDays(daysBetween(today, nextDate))}.`}
      </p>
      <div className="actions">
        {onRestart && (
          <button type="button" className="button main" data-focus="next" onClick={onRestart}>
            Start again
          </button>
        )}
        <Link to="/notes/new" className={onRestart ? 'button' : 'button main'} data-focus={onRestart ? undefined : 'next'}>
          Add a note
        </Link>
      </div>
    </div>
  );
}

export default function TodayPage({ title, state, onAction, onRestart }) {
  const { today, forgottenIds, noteIsOpen, message, landedOn } = state;
  const page = useRef(null);
  const focusNext = useRef(null); // which control gets the focus after the next render
  const [previewed, setPreviewed] = useState(null); // 'remembered', 'forgot', 'skip' or null

  const waiting = waitingNotes(state);
  const coming = comingDays(state);
  const finished = finishedCount(state);
  const hasNotes = activeCount(state) + finished > 0;
  const answeredToday = answersOn(state.history, today);
  const note = waiting[0];
  const isSecondTry = note ? forgottenIds.includes(note.id) : false;
  // The second try never moves the date, so there the note stays as it is.
  const afterRemembered = note && (isSecondTry ? note : { ...note, ...afterReview(note, today, true) });

  // Every answer replaces the card, and the button that had the focus is gone.
  // Without this, a keyboard user would start again at the top of the page.
  useEffect(() => {
    if (!focusNext.current) return;
    page.current.querySelector(`[data-focus="${focusNext.current}"]`)?.focus({ preventScroll: true });
    focusNext.current = null;
  }, [state]);

  function act(action, { typing = false } = {}) {
    // Someone who types answers wants the next answer field, not the button.
    focusNext.current = typing ? 'answer' : 'next';
    setPreviewed(null);
    onAction(action);
  }

  // Before the press, show where the card would go.
  function aimedAt() {
    if (!note) return null;
    if (previewed === 'forgot') return null;
    if (previewed === 'skip') return isSecondTry ? note.nextReviewDate : addDays(today, 1);
    if (previewed === 'remembered' || noteIsOpen) {
      return afterRemembered.isComplete ? 'finished' : afterRemembered.nextReviewDate;
    }
    return null;
  }

  const typing = state.typedAnswer !== '';
  const nextNeedsAnswer = Boolean(waiting[1]?.question);

  return (
    <main className="today" ref={page} tabIndex={-1}>
      <div className={`today-heading ${state.before ? 'has-news' : ''}`}>
        {note && <h1 className="today-title">{title}</h1>}
        <div className="message">
          <span role="status">{message}</span>
          {state.before && (
            <button type="button" className="button" onClick={() => act({ type: 'undo' })}>
              Undo
            </button>
          )}
        </div>
      </div>

      {note && (
        <section className="deck" aria-label="Review">
          {waiting.length > 2 && <i className={state.wentBack ? 'under under-new' : 'under'} />}
          {waiting.length > 1 && (
            <i className={state.wentBack && waiting.length === 2 ? 'under under-new' : 'under'} />
          )}
          <ReviewCard
            key={`${note.id} ${noteIsOpen} ${isSecondTry}`}
            note={note}
            today={today}
            isOpen={noteIsOpen}
            isSecondTry={isSecondTry}
            waitingCount={waiting.length}
            typedAnswer={state.typedAnswer}
            afterRemembered={afterRemembered}
            onShow={(typedAnswer) => act({ type: 'show', typedAnswer })}
            onRemembered={() => act({ type: 'remembered' }, { typing: typing && nextNeedsAnswer })}
            onForgot={() => act({ type: 'forgot' }, { typing: typing && nextNeedsAnswer })}
            onSkip={() => act({ type: 'skip' })}
            onPreview={setPreviewed}
          />
        </section>
      )}
      {!note && hasNotes && (
        <DoneForToday
          coming={coming}
          today={today}
          answeredCount={answeredToday.answered}
          onRestart={
            onRestart &&
            (() => {
              focusNext.current = 'next';
              onRestart();
            })
          }
        />
      )}
      {!note && !hasNotes && <NoNotesYet />}

      <Pockets counts={coming} finishedCount={finished} today={today} landedOn={landedOn} aimedAt={aimedAt()} />
    </main>
  );
}
