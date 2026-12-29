import { Link } from 'react-router-dom';
import ReadingPage from '../components/ReadingPage';

export default function HowItWorksPage() {
  return (
    <ReadingPage title="How it works">
      <h1>How it works</h1>
      <div className="explain">
        <section>
          <h2>You write a note and its question</h2>
          <p>
            We ask you the question after 2 days, then 7 days later, then 30 days later. After the third review the
            note is finished. If you are late, the next gap counts from the day you answer.
          </p>
        </section>
        <section>
          <h2>If you forget</h2>
          <p>
            You read the note again and we ask you once more the same day. Then the note starts again with the 2-day
            gap.
          </p>
        </section>
        <section>
          <h2>Adaptive dates</h2>
          <p>
            You can switch a note to adaptive dates on its own page. FSRS, an open scheduling method, then estimates
            how fast you forget this note and picks the day.
          </p>
        </section>
        <section>
          <h2>How it is built</h2>
          <p>
            React and Express, with PostgreSQL through Prisma. A review and its new date are saved in one transaction.
            The date rules are plain functions with their own tests.
          </p>
        </section>
      </div>
      <p>The notes in this demo are samples. Your answers stay in this page and reset when you refresh.</p>
      <div className="actions">
        <Link to="/" className="button main">
          Try a question
        </Link>
        <a href="https://github.com/ThureinS/solidify-with-2-7-30" className="button">
          Code on GitHub
        </a>
      </div>
    </ReadingPage>
  );
}
