import { useState } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import LoadProblem from './ui/LoadProblem';
import ReadingPage from './ui/ReadingPage';
import SolidifyShell from './components/SolidifyShell';
import Toast from './ui/Toast';
import usePageChange from './components/usePageChange';
import { formatLongDate, todayLocal } from './dates';
import AccountPage from './pages/AccountPage';
import AddNotePage from './pages/AddNotePage';
import AllNotesPage from './pages/AllNotesPage';
import CalendarPage from './pages/CalendarPage';
import { FIRST_LIST_VIEW, firstCalendarView } from './pages/firstViews';
import DesignSystemPage from './pages/DesignSystemPage';
import HowItWorksPage from './pages/HowItWorksPage';
import StatisticsPage from './pages/StatisticsPage';
import TodayPage from './pages/TodayPage';
import UsersPage from './pages/UsersPage';
import { waitingNotes } from './review/reviewReducer';
import OwnNotePage from './signedIn/OwnNotePage';
import useNotes from './signedIn/useNotes';

// Before the redesign the address of a note was /items/:id.
function OldNoteLink() {
  const { id } = useParams();
  return <Navigate to={`/notes/${id}`} replace />;
}

// The same pages as in the demo, with the person's own notes from the API.
export default function SignedInApp({ token, user, onNewTokens, onSignOut }) {
  const own = useNotes(token, user.id);
  const { state, dispatch } = own;
  const [listView, setListView] = useState(FIRST_LIST_VIEW);
  const [calendarView, setCalendarView] = useState(() => firstCalendarView(todayLocal()));
  const { pathname } = useLocation();
  usePageChange(dispatch, state?.notes);

  if (!state) {
    return (
      <SolidifyShell waitingCount={0}>
        <ReadingPage title="Today" hasHeading={false}>
          {own.loadError ? (
            <LoadProblem error={own.loadError} onTryAgain={own.load} />
          ) : (
            <p role="status">Loading your notes…</p>
          )}
        </ReadingPage>
      </SolidifyShell>
    );
  }

  const waitingCount = waitingNotes(state).length;
  return (
    <SolidifyShell waitingCount={waitingCount}>
      {own.loadError && (
        <main className="reading-page" tabIndex={-1}>
          {own.problem && <p>Your last change was not saved.</p>}
          <LoadProblem error={own.loadError} onTryAgain={own.load} />
        </main>
      )}
      {/* Hidden, not removed: a text someone is writing is still there after
          "Try again". display: contents is as if this <div> did not exist. */}
      <div style={{ display: own.loadError ? 'none' : 'contents' }}>
        <Routes>
          <Route
            index
            element={
              <TodayPage
                title="Today"
                state={state.before || waitingCount === 0 ? state : { ...state, message: formatLongDate(state.today) }}
                onAction={own.act}
              />
            }
          />
          <Route
            path="notes"
            element={
              <AllNotesPage state={state} view={listView} onView={setListView} notesSource={own.notesSource} />
            }
          />
          <Route path="notes/new" element={<AddNotePage today={state.today} onAdd={own.addNote} />} />
          <Route
            path="notes/:id"
            element={
              <OwnNotePage
                key={pathname}
                token={token}
                loadCount={own.loadCount}
                state={state}
                dispatch={dispatch}
                onAction={own.act}
                onEdit={own.editNote}
              />
            }
          />
          <Route
            path="calendar"
            element={
              <CalendarPage
                state={state}
                view={calendarView}
                onView={setCalendarView}
                notesSource={own.notesSource}
              />
            }
          />
          <Route path="how-it-works" element={<HowItWorksPage />} />
          <Route path="design-system" element={<DesignSystemPage />} />
          <Route
            path="account"
            element={<AccountPage token={token} user={user} onNewTokens={onNewTokens} onSignOut={onSignOut} />}
          />
          <Route path="account/statistics" element={<StatisticsPage token={token} today={state.today} />} />
          {user.role === 'ADMIN' && <Route path="account/users" element={<UsersPage token={token} me={user} />} />}
          <Route path="account/*" element={<Navigate to="/account" replace />} />
          <Route path="items/:id" element={<OldNoteLink />} />
          <Route path="history" element={<Navigate to="/calendar" replace />} />
          <Route path="stats" element={<Navigate to="/account/statistics" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      {!own.loadError &&
        (own.problem ? (
          <Toast message={own.problem} button="Close" onPress={own.closeProblem} />
        ) : (
          pathname !== '/' && (
            <Toast
              message={state.before ? state.message : ''}
              number={state.messageNumber}
              onPress={() => own.act({ type: 'undo' })}
            />
          )
        ))}
    </SolidifyShell>
  );
}
