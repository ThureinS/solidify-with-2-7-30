import { useReducer } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import SolidifyShell from './components/SolidifyShell';
import { todayLocal } from './dates';
import { reviewReducer, startDemo, waitingNotes } from './demo/reviewReducer';
import TodayPage from './pages/TodayPage';

// TODO(milestone 2): replace with the real pages.
function NotBuiltYet({ title }) {
  return (
    <main className="reading-page">
      <h1>{title}</h1>
      <p>This page is not built yet.</p>
    </main>
  );
}

// What a visitor sees without an account: the whole product with sample notes.
// The notes live here, above the pages, so they survive a change of tab.
export default function DemoApp() {
  const [state, dispatch] = useReducer(reviewReducer, undefined, () => startDemo(todayLocal()));

  return (
    <SolidifyShell waitingCount={waitingNotes(state).length}>
      <Routes>
        <Route index element={<TodayPage state={state} dispatch={dispatch} />} />
        <Route path="notes" element={<NotBuiltYet title="All notes" />} />
        <Route path="calendar" element={<NotBuiltYet title="Calendar" />} />
        <Route path="how-it-works" element={<NotBuiltYet title="How it works" />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </SolidifyShell>
  );
}
