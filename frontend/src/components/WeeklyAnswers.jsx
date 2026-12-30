import { useState } from 'react';
import { addDays, formatDate } from '../dates';
import Sheet from '../ui/Sheet';

const WEEKS_SHOWN = 26;

function weekName(week, today) {
  return addDays(week.weekStart, 7) > today ? 'This week' : `Week of ${formatDate(week.weekStart)}`;
}

function weekResult({ reviewed, skipped }) {
  return `${reviewed} answered${skipped > 0 ? `, ${skipped} skipped` : ''}`;
}

// The answers of the last half year, one column per week. weekly comes from the
// API and has every week, also the empty ones. The columns show answers only:
// the app does not know how many notes were due in a week, so it shows no rate.
export default function WeeklyAnswers({ weekly, today }) {
  const weeks = weekly.slice(-WEEKS_SHOWN);
  const [picked, setPicked] = useState(weeks.length - 1);
  const most = Math.max(1, ...weeks.map((week) => week.reviewed));
  const sentence = `${weekName(weeks[picked], today)}: ${weekResult(weeks[picked])}`;
  const activeWeeks = weekly.filter((week) => week.reviewed + week.skipped > 0).reverse();

  return (
    <Sheet title="Answers per week" className="chart">
      <p>
        <b className="chart-value">{sentence}</b>
      </p>
      <div className="plot">
        <span className="plot-line" style={{ top: 0 }}>
          {most}
        </span>
        <span className="plot-line" style={{ top: '100%' }}>
          0
        </span>
        <div className="columns" aria-hidden="true">
          {weeks.map((week, i) => (
            <span
              key={week.weekStart}
              className={i === picked ? 'column column-picked' : 'column'}
              onPointerEnter={() => setPicked(i)}
              onClick={() => setPicked(i)}
            >
              <i style={{ height: `${(week.reviewed / most) * 100}%` }} />
            </span>
          ))}
        </div>
      </div>
      {weeks.length > 1 && (
        <input
          type="range"
          aria-label="Week"
          aria-valuetext={sentence}
          min={0}
          max={weeks.length - 1}
          value={picked}
          // The thumb stands under the middle of its column.
          style={{ '--edge': `calc((100% - 3rem) / ${2 * weeks.length})` }}
          onChange={(event) => setPicked(Number(event.target.value))}
        />
      )}
      <p className="plot-ends">
        <small>{formatDate(weeks[0].weekStart)}</small>
        {weeks.length > 1 && <small>This week</small>}
      </p>
      <details>
        <summary>All weeks as a table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Week of</th>
              <th scope="col">Answered</th>
              <th scope="col">Skipped</th>
            </tr>
          </thead>
          <tbody>
            {activeWeeks.map((week) => (
              <tr key={week.weekStart}>
                <th scope="row">
                  {formatDate(week.weekStart)} {week.weekStart.slice(0, 4)}
                </th>
                <td>{week.reviewed}</td>
                <td>{week.skipped}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </Sheet>
  );
}
