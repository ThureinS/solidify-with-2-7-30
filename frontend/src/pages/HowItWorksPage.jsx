import MemoryCurve from '../components/MemoryCurve';
import ReviewPath from '../components/ReviewPath';
import { addDays, todayLocal } from '../dates';
import { intervalDays } from '../review/fsrs';
import Button from '../ui/Button';
import ReadingPage from '../ui/ReadingPage';
import Sheet from '../ui/Sheet';

const SAMPLE_STABILITY = 10; // days until the chance is 90 %

export default function HowItWorksPage({ isDemo }) {
  const today = todayLocal();
  const sampleNote = {
    stability: SAMPLE_STABILITY,
    lastReviewDate: today,
    nextReviewDate: addDays(today, intervalDays(SAMPLE_STABILITY)),
  };

  return (
    <ReadingPage title="How it works" lead="Learn one thing today. We ask you about it three times.">
      <ReviewPath today={today} />
      <div className="explain">
        <Sheet title="If you forget" className="text-sheet">
          <p>We ask again the same day. Then the note starts over.</p>
        </Sheet>
        <Sheet title="Adaptive dates" className="text-sheet">
          <p>Or the app picks each day from your answers, with the open method FSRS.</p>
        </Sheet>
      </div>
      <MemoryCurve note={sampleNote} today={today} />
      <p className="note">An example of adaptive dates, with a sample note answered today. Move the slider.</p>
      <Sheet title="How it is built" className="text-sheet">
        <p>React, Express, PostgreSQL and Prisma, with tests.</p>
        <div className="actions">
          <Button href="https://github.com/ThureinS/solidify-with-2-7-30">Code on GitHub</Button>
          <Button to="/design-system">Design system</Button>
        </div>
      </Sheet>
      {isDemo && <p>The demo uses sample notes. A refresh resets them.</p>}
      <div>
        <Button kind="main" to="/">
          {isDemo ? 'Try a question' : 'Back to Today'}
        </Button>
      </div>
    </ReadingPage>
  );
}
