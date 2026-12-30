import { useCallback } from 'react';
import { getStats } from '../api';
import useLoaded from '../components/useLoaded';
import WeeklyAnswers from '../components/WeeklyAnswers';
import Button from '../ui/Button';
import LoadProblem from '../ui/LoadProblem';
import ReadingPage from '../ui/ReadingPage';
import Sheet from '../ui/Sheet';

function Numbers({ title, numbers }) {
  return (
    <Sheet title={title}>
      <dl className="numbers">
        {numbers.map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </Sheet>
  );
}

export default function StatisticsPage({ token, today }) {
  const load = useCallback(() => getStats(token), [token]);
  const { data: stats, error, tryAgain } = useLoaded(load);

  let content = <p role="status">Loading…</p>;
  if (error) content = <LoadProblem error={error} onTryAgain={tryAgain} />;
  if (stats) {
    const { AGAIN, HARD, GOOD, EASY } = stats.adaptiveGrades;
    const remembered = HARD + GOOD + EASY;
    content = (
      <>
        {stats.weekly.length > 0 ? (
          <WeeklyAnswers weekly={stats.weekly} today={today} />
        ) : (
          <p>No answers yet. They appear here after your first one.</p>
        )}
        <div className="account-parts">
          <Numbers
            title="Your notes"
            numbers={[
              { label: '2, 7, 30 days', value: stats.itemsByMode.FIXED },
              { label: 'Adaptive dates', value: stats.itemsByMode.ADAPTIVE },
            ]}
          />
          {remembered + AGAIN > 0 && (
            // By the mode a note has now: its older answers count too.
            <Numbers
              title="Answers on adaptive notes"
              numbers={[
                { label: 'Remembered', value: remembered },
                { label: 'Forgotten', value: AGAIN },
              ]}
            />
          )}
        </div>
      </>
    );
  }

  return (
    <ReadingPage title="Statistics">
      {content}
      <div>
        <Button to="/account">Back to Account</Button>
      </div>
    </ReadingPage>
  );
}
