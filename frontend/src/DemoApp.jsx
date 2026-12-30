import { useMemo, useReducer, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import SolidifyShell from './components/SolidifyShell';
import Toast from './ui/Toast';
import usePageChange from './components/usePageChange';
import { todayLocal } from './dates';
import { startDemo } from './demo/startDemo';
import { findInNotes } from './notes';
import AccountFormPage from './pages/AccountFormPage';
import AddNotePage from './pages/AddNotePage';
import AllNotesPage from './pages/AllNotesPage';
import CalendarPage from './pages/CalendarPage';
import { FIRST_LIST_VIEW, firstCalendarView } from './pages/firstViews';
import DesignSystemPage from './pages/DesignSystemPage';
import HowItWorksPage from './pages/HowItWorksPage';
import NotePage from './pages/NotePage';
import TodayPage from './pages/TodayPage';
import { newNote, reviewReducer, waitingNotes } from './review/reviewReducer';

// What a visitor sees without an account: the whole product with sample notes.
// The notes live here, above the pages, so they survive a change of tab.
// endedBecause: why a signed-in person is suddenly here, or ''.
export default function DemoApp({ onLoggedIn, endedBecause }) {
  const [state, dispatch] = useReducer(reviewReducer, undefined, () => startDemo(todayLocal()));
  const [listView, setListView] = useState(FIRST_LIST_VIEW);
  const [calendarView, setCalendarView] = useState(() => firstCalendarView(state.today));
  const { pathname } = useLocation();
  usePageChange(dispatch, state.notes);
  // Every note of the demo has an id that starts with sample- or demo-.
  const isRealNote = /^\/notes\/(?!new$|sample-|demo-)./.test(pathname);

  // All sample notes are in the browser, so every search has its answer at once.
  const notesSource = useMemo(() => ({ known: (query) => findInNotes(state.notes, query) }), [state.notes]);

  function addNote({ question, text }) {
    dispatch({ type: 'add', note: newNote({ id: `demo-${Date.now()}`, question, text, today: state.today }) });
  }

  const signIn = <AccountFormPage key="signIn" kind="signIn" lead={endedBecause} onLoggedIn={onLoggedIn} />;

  // Without a word, the sample notes would look like the person's own notes.
  if (endedBecause) return <SolidifyShell isDemo>{signIn}</SolidifyShell>;

  return (
    <SolidifyShell waitingCount={waitingNotes(state).length} isDemo>
      <Routes>
        <Route
          index
          element={
            <TodayPage
              title="Remember what you learned"
              state={state}
              onAction={dispatch}
              onRestart={() => dispatch({ type: 'start', state: startDemo(todayLocal()) })}
            />
          }
        />
        <Route
          path="notes"
          element={
            <AllNotesPage state={state} isDemo view={listView} onView={setListView} notesSource={notesSource} />
          }
        />
        <Route path="notes/new" element={<AddNotePage today={state.today} isDemo onAdd={addNote} />} />
        <Route
          path={isRealNote ? 'no-note' : 'notes/:id'}
          element={
            <NotePage
              state={state}
              isDemo
              onAction={dispatch}
              onEdit={(id, changes) => dispatch({ type: 'edit', id, ...changes })}
            />
          }
        />
        <Route
          path="calendar"
          element={
            <CalendarPage
              state={state}
              isDemo
              view={calendarView}
              onView={setCalendarView}
              notesSource={notesSource}
            />
          }
        />
        <Route path="how-it-works" element={<HowItWorksPage isDemo />} />
        <Route path="design-system" element={<DesignSystemPage />} />
        <Route
          path="create-account"
          element={<AccountFormPage key="create" kind="create" onLoggedIn={onLoggedIn} />}
        />
        <Route path="sign-in" element={signIn} />
        {/* A link to someone's own page (a note, the account) asks for sign-in first. */}
        {isRealNote && <Route path="notes/:id" element={signIn} />}
        <Route path="items/*" element={signIn} />
        <Route path="history" element={signIn} />
        <Route path="stats" element={signIn} />
        <Route path="account/*" element={signIn} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {pathname !== '/' && (
        <Toast
          message={state.before ? state.message : ''}
          number={state.messageNumber}
          onPress={() => dispatch({ type: 'undo' })}
        />
      )}
    </SolidifyShell>
  );
}
