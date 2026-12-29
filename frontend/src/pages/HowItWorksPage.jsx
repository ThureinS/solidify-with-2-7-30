import { Link } from 'react-router-dom';
import ReadingPage from '../components/ReadingPage';

export default function HowItWorksPage({ isDemo }) {
  return (
    <ReadingPage title="How it works">
      <h1>How it works</h1>
      <div className="explain">
        <section>
          <h2>2, 7 and 30 days</h2>
          <p>We ask your question after 2 days, then 7, then 30.</p>
        </section>
        <section>
          <h2>If you forget</h2>
          <p>We ask again the same day. Then the note starts over.</p>
        </section>
        <section>
          <h2>Adaptive dates</h2>
          <p>Or let FSRS, an open method, pick each day from your answers.</p>
        </section>
        <section>
          <h2>How it is built</h2>
          <p>React, Express, PostgreSQL and Prisma, with tests.</p>
        </section>
      </div>
      {isDemo && <p>The demo uses sample notes. A refresh resets them.</p>}
      <div className="actions">
        <Link to="/" className="button main">
          {isDemo ? 'Try a question' : 'Back to Today'}
        </Link>
        <a href="https://github.com/ThureinS/solidify-with-2-7-30" className="button">
          Code on GitHub
        </a>
      </div>
    </ReadingPage>
  );
}
