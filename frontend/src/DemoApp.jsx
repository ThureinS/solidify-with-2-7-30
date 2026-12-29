import { useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import SolidifyShell from './components/SolidifyShell';
import Toast from './components/Toast';
import { todayLocal } from './dates';
import { reviewReducer, startDemo, waitingNotes } from './demo/reviewReducer';
import AccountFormPage from './pages/AccountFormPage';
import AddNotePage from './pages/AddNotePage';
import AllNotesPage from './pages/AllNotesPage';
import CalendarPage from './pages/CalendarPage';
import { FIRST_LIST_VIEW, firstCalendarView } from './pages/firstViews';
import HowItWorksPage from './pages/HowItWorksPage';
import NotePage from './pages/NotePage';
import TodayPage from './pages/TodayPage';

// What a visitor sees without an account: the whole product with sample notes.
// The notes live here, above the pages, so they survive a change of tab.
export default function DemoApp({ onLoggedIn }) {
  const [state, dispatch] = useReducer(reviewReducer, undefined, () => startDemo(todayLocal()));
  const [listView, setListView] = useState(FIRST_LIST_VIEW);
  const [calendarView, setCalendarView] = useState(() => firstCalendarView(state.today));
  const { pathname } = useLocation();
  const navigationType = useNavigationType();
  const lastPathname = useRef(pathname);

  // Before the new page is painted: clear the old message and start at the
  // top. After "back" (POP) the browser itself returns to the old place.
  useLayoutEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    dispatch({ type: 'changePage' });
    if (navigationType !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  // When the control with the focus is gone (a link to another page, "Delete"),
  // the keyboard goes on from the page and not from the top of the window.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (!isFirstRender.current && document.activeElement === document.body) {
      // No page yet while an unknown address is on its way to Today.
      document.querySelector('.solidify main')?.focus({ preventScroll: true });
    }
    isFirstRender.current = false;
  }, [pathname, state.notes]);

  const signIn = <AccountFormPage key="signIn" kind="signIn" onLoggedIn={onLoggedIn} />;

  return (
    <SolidifyShell waitingCount={waitingNotes(state).length}>
      <Routes>
        <Route index element={<TodayPage state={state} dispatch={dispatch} />} />
        <Route
          path="notes"
          element={
            <AllNotesPage notes={state.notes} today={state.today} view={listView} onView={setListView} />
          }
        />
        <Route path="notes/new" element={<AddNotePage today={state.today} dispatch={dispatch} />} />
        <Route
          path="notes/:id"
          element={<NotePage notes={state.notes} today={state.today} dispatch={dispatch} />}
        />
        <Route
          path="calendar"
          element={<CalendarPage state={state} view={calendarView} onView={setCalendarView} />}
        />
        <Route path="how-it-works" element={<HowItWorksPage />} />
        <Route
          path="create-account"
          element={<AccountFormPage key="create" kind="create" onLoggedIn={onLoggedIn} />}
        />
        <Route path="sign-in" element={signIn} />
        {/* A link to someone's own page (a note, the history) asks for sign-in first. */}
        <Route path="items/*" element={signIn} />
        <Route path="history" element={signIn} />
        <Route path="stats" element={signIn} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {pathname !== '/' && (
        <Toast message={state.before ? state.message : ''} onUndo={() => dispatch({ type: 'undo' })} />
      )}
    </SolidifyShell>
  );
}
