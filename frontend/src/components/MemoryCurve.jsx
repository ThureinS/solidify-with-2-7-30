import { useState } from 'react';
import { addDays, daysBetween, formatDateNear, formatDateOrToday } from '../dates';
import { recallAfter } from '../review/fsrs';
import Sheet from '../ui/Sheet';

const LOWEST = 0.5; // the bottom of the drawing is 50 %, the top is 100 %
const POINTS = 60;

const percent = (recall) => `${Math.round(recall * 100)}%`;
const height = (recall) => ((1 - recall) / (1 - LOWEST)) * 100; // from the top, in %

// Only for a note with adaptive dates: how the chance to remember it falls
// after the last answer. The numbers come from the note's own FSRS state.
export default function MemoryCurve({ note, today }) {
  const { stability, lastReviewDate, nextReviewDate } = note;
  const daysToToday = daysBetween(lastReviewDate, today);
  const daysToNext = daysBetween(lastReviewDate, nextReviewDate);
  const lastDay = Math.max(daysToNext * 4, daysToToday, 4);
  const [day, setDay] = useState(daysToToday);

  const left = (days) => (days / lastDay) * 100;
  const line = Array.from({ length: POINTS + 1 }, (_, i) => {
    const days = (lastDay * i) / POINTS;
    return `${left(days)},${height(recallAfter(stability, days))}`;
  }).join(' ');

  const recall = recallAfter(stability, day);
  const sentence = `${formatDateOrToday(addDays(lastReviewDate, day), today)}: ${percent(recall)}`;

  return (
    <Sheet title="Chance that you remember it" className="chart">
      <p>
        <b className="chart-value">{sentence}</b>
      </p>
      <div className="plot">
        {[1, 0.75, LOWEST].map((mark) => (
          <span key={mark} className="plot-line" style={{ top: `${height(mark)}%` }}>
            {percent(mark)}
          </span>
        ))}
        <span className="plot-next" style={{ left: `${left(daysToNext)}%` }}>
          <span>Next {formatDateNear(nextReviewDate, today)}</span>
        </span>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <polyline points={line} />
        </svg>
        <i className="plot-dot" style={{ left: `${left(day)}%`, top: `${height(recall)}%` }} />
      </div>
      <input
        type="range"
        aria-label="Day"
        aria-valuetext={sentence}
        min={0}
        max={lastDay}
        value={day}
        onChange={(event) => setDay(Number(event.target.value))}
      />
      <p className="plot-ends">
        <small>Last answer</small>
        <small>{formatDateNear(addDays(lastReviewDate, lastDay), today)}</small>
      </p>
    </Sheet>
  );
}
