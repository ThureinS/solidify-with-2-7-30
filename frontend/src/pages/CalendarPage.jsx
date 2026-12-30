import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import useFoundNotes from '../components/useFoundNotes';
import {
  addDays,
  addMonths,
  daysBetween,
  daysOfMonth,
  emptyDaysBefore,
  formatDate,
  formatLongDate,
  inDays,
  monthName,
  monthOf,
  plural,
} from '../dates';
import { answersOn, comingDays, waitingNotes } from '../review/reviewReducer';
import Button from '../ui/Button';
import ReadingPage from '../ui/ReadingPage';
import Sheet from '../ui/Sheet';
import { MONTHS_AHEAD, MONTHS_BACK } from './firstViews';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MOST_NOTES_IN_DETAILS = 5;
const MOST_COMING_DAYS = 4;

// What the calendar knows about one day.
function describeDay(date, { today, history, coming, busiestDay }) {
  if (date > today) {
    const count = coming[date] ?? 0;
    return { count, look: count > 0 ? 'day-to-come' : '' };
  }
  const count = answersOn(history, date).answered;
  if (date === today) return { count, look: 'day-today' };
  // Four strengths of colour, measured against the person's own busiest day.
  return { count, look: count > 0 ? `day-level-${Math.ceil((count / busiestDay) * 4)}` : '' };
}

function DayCell({ date, facts, isPicked, onPick }) {
  const { count, look } = describeDay(date, facts);
  const isToday = date === facts.today;
  const dayNumber = Number(date.slice(8));
  const content = (
    <>
      <span>
        {isToday && <span className="not-narrow">Today</span>}
        <span className={isToday ? 'narrow-only' : undefined}>{dayNumber}</span>
      </span>
      {/* A screen reader reads "5 December: 2 notes answered". */}
      <span className="visually-hidden">
        {isToday && `${dayNumber} `}
        {monthName(date)}: {plural(count, 'note')} {date > facts.today ? 'to answer' : 'answered'}
      </span>
      {count > 0 && <b aria-hidden="true">{count}</b>}
    </>
  );
  if (count === 0 && !isToday) return <div className="calendar-day">{dayNumber}</div>;
  return (
    <button
      type="button"
      className={`calendar-day ${look}`}
      data-date={date}
      aria-pressed={isPicked}
      onClick={() => onPick(date)}
    >
      {content}
    </button>
  );
}

function MonthSheet({ month, firstMonth, lastMonth, facts, pickedDay, onMonth, onPick }) {
  const isFirst = month <= firstMonth;
  const isLast = month >= lastMonth;
  return (
    <Sheet aria-label="Month">
      <div className="month-top">
        <h2 aria-live="polite">
          {monthName(month)} {month.slice(0, 4)}
        </h2>
        {/* aria-disabled, not disabled: the button keeps the focus at the last month. */}
        <Button
          aria-label="Month before"
          aria-disabled={isFirst}
          onClick={() => !isFirst && onMonth(addMonths(month, -1))}
        >
          ‹
        </Button>
        <Button
          aria-label="Month after"
          aria-disabled={isLast}
          onClick={() => !isLast && onMonth(addMonths(month, 1))}
        >
          ›
        </Button>
      </div>
      <div className="month-days">
        {WEEKDAYS.map((name) => (
          <span key={name} className="weekday">
            {name[0]}
            <span className="not-narrow">{name.slice(1)}</span>
          </span>
        ))}
        {Array.from({ length: emptyDaysBefore(month) }, (_, i) => (
          <span key={i} />
        ))}
        {daysOfMonth(month).map((date) => (
          <DayCell key={date} date={date} facts={facts} isPicked={date === pickedDay} onPick={onPick} />
        ))}
      </div>
      <p className="calendar-key">
        <span>
          <i className="calendar-day day-level-3" />
          Answered
        </span>
        <span>
          <i className="calendar-day day-to-come" />
          To come
        </span>
        <span>
          <b>3</b>
          Notes that day
        </span>
      </p>
    </Sheet>
  );
}

// Today, while notes wait: the number says what is left, not "0 answered".
function WaitingToday({ waitingCount, answeredCount }) {
  return (
    <>
      <h2>Today</h2>
      <div className="big-number">{waitingCount}</div>
      <p>
        {waitingCount === 1 ? 'note' : 'notes'} to answer.
        {answeredCount > 0 && ` ${answeredCount} answered so far.`}
      </p>
      <Button kind="main" to="/">
        Answer now
      </Button>
    </>
  );
}

function PastDay({ date, today, history }) {
  const { answered: count, remembered, forgot } = answersOn(history, date);
  // Old answers do not say if the note was remembered, so the two numbers can
  // add up to less than the count.
  let result = '';
  if (count > 0 && remembered === count) result = 'All remembered.';
  else if (forgot > 0) result = `${remembered} remembered, ${forgot} forgotten.`;
  return (
    <>
      <h2>{date === today ? 'Today' : formatLongDate(date)}</h2>
      <div className="big-number">{count}</div>
      <p>
        {count === 1 ? 'note' : 'notes'} answered. {result}
      </p>
    </>
  );
}

// found: the first notes of this day, or null while they load.
function ComingDay({ date, today, count, found }) {
  const more = count - MOST_NOTES_IN_DETAILS;
  return (
    <>
      <h2>{formatLongDate(date)}</h2>
      <p>
        {plural(count, 'note')} {inDays(daysBetween(today, date))}
      </p>
      <ul className="day-list">
        {found?.notes.map((note) => (
          <li key={note.id}>
            <Link to={`/notes/${note.id}`}>{note.question || note.text}</Link>
          </li>
        ))}
      </ul>
      {more > 0 && <p>{plural(more, 'more note')}.</p>}
    </>
  );
}

function ComingUp({ today, coming, onPick }) {
  const dates = Object.keys(coming).sort().slice(0, MOST_COMING_DAYS);
  if (dates.length === 0) return null;
  return (
    <>
      <h3>Coming up</h3>
      <ul className="day-list">
        {dates.map((date) => (
          <li key={date}>
            <button type="button" onClick={() => onPick(date)}>
              <span>{date === addDays(today, 1) ? 'Tomorrow' : formatDate(date)}</span>
              <span>{plural(coming[date], 'note')}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function SmallMonth({ month, facts, isShown, onClick }) {
  const days = daysOfMonth(month).map((date) => ({ date, ...describeDay(date, facts) }));
  const sum = (part) => part.reduce((total, { count }) => total + count, 0);
  const answered = sum(days.filter(({ date }) => date <= facts.today));
  const toCome = sum(days.filter(({ date }) => date > facts.today));
  const isToCome = month > facts.today;
  return (
    <button
      type="button"
      aria-pressed={isShown}
      onClick={onClick}
    >
      <span>
        <b>{monthName(month).slice(0, 3)}</b>
        <small>{plural(isToCome ? toCome : answered, 'note')}</small>
        <span className="visually-hidden">{isToCome ? 'to come' : 'answered'}</span>
      </span>
      <span className="small-month">
        {Array.from({ length: emptyDaysBefore(month) }, (_, i) => (
          <i key={i} className="no-day" />
        ))}
        {days.map(({ date, look }) => (
          <i key={date} className={look} />
        ))}
      </span>
    </button>
  );
}

// What you answered and what is coming, on one page. view is kept by the
// parent, so the picked day is still there after "back".
export default function CalendarPage({ state, isDemo, view, onView, notesSource }) {
  const { today, history } = state;
  const page = useRef(null);
  const focusPickedDay = useRef(false);

  const coming = comingDays(state);
  // The last note of the picked day may be gone since. Then show today again.
  const pickedDay = view.day > today && !coming[view.day] ? today : view.day;
  const { found } = useFoundNotes(
    pickedDay > today ? { due: pickedDay, show: 'active', search: '', limit: MOST_NOTES_IN_DETAILS } : null,
    notesSource,
  );
  const waitingCount = waitingNotes(state).length;
  const isWaitingToday = pickedDay === today && waitingCount > 0;

  const firstMonth = addMonths(monthOf(today), -MONTHS_BACK);
  const lastMonth = addMonths(monthOf(today), MONTHS_AHEAD);
  const answered = Object.entries(history)
    .filter(([date]) => date >= firstMonth)
    .map(([, day]) => day.answered);
  const total = answered.reduce((sum, count) => sum + count, 0);
  const facts = { today, history, coming, busiestDay: Math.max(1, ...answered) };
  const months = Array.from({ length: MONTHS_BACK + MONTHS_AHEAD + 1 }, (_, i) => addMonths(firstMonth, i));

  function pickDay(date) {
    focusPickedDay.current = true;
    onView({ month: monthOf(date), day: date });
  }

  // A press in the list "Coming up" replaces that list, so the focus goes to
  // the same day in the month.
  useEffect(() => {
    if (!focusPickedDay.current) return;
    focusPickedDay.current = false;
    page.current.querySelector(`[data-date="${pickedDay}"]`)?.focus({ preventScroll: true });
  }, [view, pickedDay]);

  return (
    <ReadingPage title="Calendar" lead={`${isDemo ? 'Sample numbers: ' : ''}${plural(total, 'note')} answered since ${monthName(firstMonth)}`}>
      <div className="calendar" ref={page}>
        <MonthSheet
          month={view.month}
          firstMonth={firstMonth}
          lastMonth={lastMonth}
          facts={facts}
          pickedDay={pickedDay}
          onMonth={(month) => onView({ ...view, month })}
          onPick={pickDay}
        />
        <Sheet className="day-details" aria-label="The day you picked">
          {pickedDay > today && (
            <ComingDay date={pickedDay} today={today} count={coming[pickedDay] ?? 0} found={found} />
          )}
          {isWaitingToday && (
            <WaitingToday waitingCount={waitingCount} answeredCount={answersOn(history, today).answered} />
          )}
          {pickedDay <= today && !isWaitingToday && <PastDay date={pickedDay} today={today} history={history} />}
          {pickedDay === today && <ComingUp today={today} coming={coming} onPick={pickDay} />}
        </Sheet>
      </div>
      <Sheet className="year" aria-label="Year">
        {months.map((month) => (
          <SmallMonth
            key={month}
            month={month}
            facts={facts}
            isShown={month === view.month}
            onClick={() => {
              onView({ ...view, month });
              page.current.scrollIntoView({ block: 'nearest' });
            }}
          />
        ))}
      </Sheet>
    </ReadingPage>
  );
}
