import { Link } from 'react-router-dom';
import { addDays, daysBetween, formatDate, plural, weekdayLetter } from '../dates';

const POCKETS = [
  { days: 2, from: 1, to: 2 },
  { days: 7, from: 3, to: 7 },
  { days: 30, from: 8, to: 30 },
];
const MOST_EDGES = 4;

// The number of notes for each coming day: { '2026-12-31': 4, ... }
function countByDate(notes, today) {
  const counts = {};
  for (const note of notes) {
    if (!note.isComplete && note.nextReviewDate > today) {
      counts[note.nextReviewDate] = (counts[note.nextReviewDate] ?? 0) + 1;
    }
  }
  return counts;
}

// The top edges of the cards inside a pocket. The newest one is yellow and
// falls in from the deck.
function CardEdges({ count, hasNewCard }) {
  const oldEdges = Math.max(0, Math.min(count - (hasNewCard ? 1 : 0), MOST_EDGES));
  return (
    <>
      {Array.from({ length: oldEdges }, (_, i) => (
        <span key={i} className="edge" style={{ top: 30 - (oldEdges - i) * 6 }} />
      ))}
      {hasNewCard && <span className="edge edge-new" />}
    </>
  );
}

// The coming days as three pockets, and one for finished notes. landedOn is
// where the last card went; aimedAt is where the card would go now. Both are
// a date, 'finished' or null.
export default function Pockets({ notes, today, landedOn, aimedAt }) {
  const counts = countByDate(notes, today);
  const finishedCount = notes.filter((note) => note.isComplete).length;
  const lastDay = addDays(today, 30);
  const laterCount = Object.entries(counts).reduce((sum, [date, count]) => (date > lastDay ? sum + count : sum), 0);

  // The last pocket also takes every date after its last day.
  function isInPocket(date, pocket) {
    if (!date || date === 'finished') return false;
    const days = daysBetween(today, date);
    return days >= pocket.from && (days <= pocket.to || pocket.to === 30);
  }

  const pockets = POCKETS.map((pocket) => {
    const dates = Array.from({ length: pocket.to - pocket.from + 1 }, (_, i) => addDays(today, pocket.from + i));
    const total = Object.entries(counts).reduce(
      (sum, [date, count]) => (isInPocket(date, pocket) ? sum + count : sum),
      0,
    );
    return { ...pocket, dates, total };
  });

  const summary = pockets.map(({ days, total }) => `${plural(total, 'note')} in ${days} days`).join(', ');

  return (
    <Link
      to="/calendar"
      className="pockets"
      aria-label={`Coming up: ${summary}, ${finishedCount} finished. Open the calendar.`}
    >
      {pockets.map((pocket) => (
        <span key={pocket.days} className={`slot ${isInPocket(aimedAt, pocket) ? 'slot-aimed' : ''}`}>
          <CardEdges count={pocket.total} hasNewCard={isInPocket(landedOn, pocket)} />
          <span className="pocket">
            <span>
              <span className="wide-only">In </span>
              {pocket.days} days
            </span>
            <small>
              {plural(pocket.total, 'note')}
              <span className="wide-only">
                {pocket.to === 30 && laterCount > 0
                  ? `, ${laterCount} of them after ${formatDate(lastDay)}`
                  : ` by ${formatDate(pocket.dates.at(-1))}`}
              </span>
            </small>
            <span className="days">
              {pocket.dates.map((date) => (
                <span
                  key={date}
                  className={`day ${date === aimedAt ? 'day-aimed' : ''} ${date === landedOn ? 'day-landed' : ''}`}
                >
                  {weekdayLetter(date)}
                  <br />
                  {Number(date.slice(8))}
                  <b className={counts[date] ? 'day-has-notes' : ''}>{counts[date]}</b>
                </span>
              ))}
            </span>
          </span>
        </span>
      ))}
      <span className={`slot ${aimedAt === 'finished' ? 'slot-aimed' : ''}`}>
        <CardEdges count={finishedCount} hasNewCard={landedOn === 'finished'} />
        <span className="pocket">
          <span>Finished</span>
          <small>{plural(finishedCount, 'note')}</small>
        </span>
      </span>
    </Link>
  );
}
