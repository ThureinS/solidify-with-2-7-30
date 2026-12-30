import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  getMe,
  logout,
  getRefreshToken,
  storeRefreshToken,
  clearRefreshToken,
  setAuthHandlers,
  TOKEN_KEY,
  userIdOf,
} from './api';
import LoadProblem from './ui/LoadProblem';
import Button from './ui/Button';
import ReadingPage from './ui/ReadingPage';
import SolidifyShell from './components/SolidifyShell';
import DemoApp from './DemoApp';
import SignedInApp from './SignedInApp';

function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  // Set when /auth/me failed for another reason than the session (server down,
  // offline), so the page can offer to try again. A new attempt asks again.
  const [meError, setMeError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  // Why the session ended by itself. It shows until the person goes to another
  // page: every page has its own location.key.
  const [ended, setEnded] = useState(null); // { reason, key }
  const { key } = useLocation();

  // Also used by login and change-password, both of which hand back a fresh
  // { accessToken, refreshToken } pair the same way a token refresh does.
  function handleLoggedIn(accessToken, refreshToken) {
    localStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) storeRefreshToken(refreshToken);
    setMeError(null);
    setEnded(null);
    setToken(accessToken);
  }

  function handleLogout() {
    const refreshToken = getRefreshToken();
    // Best-effort: revokes server-side, but the session ends client-side
    // either way -- a network blip here shouldn't trap the user logged in.
    if (refreshToken) logout(refreshToken).catch(() => {});
    localStorage.removeItem(TOKEN_KEY);
    clearRefreshToken();
    setToken(null);
    setUser(null);
  }

  function handleSessionEnd(reason) {
    handleLogout();
    setEnded({ reason, key });
  }

  // Re-registered every render (cheap: two variable assignments) rather than
  // once in a useEffect, so api.js's single-flight refresh always calls the
  // current closures instead of ones captured stale from an earlier render.
  setAuthHandlers({ onTokensRefreshed: handleLoggedIn, onSessionEnd: handleSessionEnd });

  // All tabs have the same session. When another tab signs out, signs in or gets
  // a new token, this one follows, so a note never goes to the wrong account.
  useEffect(() => {
    function followOtherTab(event) {
      if (event.key !== TOKEN_KEY && event.key !== null) return;
      const newToken = localStorage.getItem(TOKEN_KEY);
      setToken(newToken);
      setUser((old) => (newToken && old?.id === userIdOf(newToken) ? old : null));
    }
    window.addEventListener('storage', followOtherTab);
    return () => window.removeEventListener('storage', followOtherTab);
  }, []);

  // Learn who we are whenever the token changes (mount + after login).
  useEffect(() => {
    if (!token) {
      setUser(null);
      return undefined;
    }
    // `cancelled` ignores a stale response if the token changes again mid-flight
    // (e.g. fast logout -> login), so an older /auth/me can't overwrite a newer user.
    let cancelled = false;
    setMeError(null);
    getMe(token)
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch((err) => {
        if (cancelled) return;
        // 401/403 = token expired or account suspended -> session is over, log out.
        // Other errors (5xx, offline) are transient: keep the token, offer a retry.
        if (err.status === 401 || err.status === 403) handleLogout();
        else setMeError(err);
      });
    return () => {
      cancelled = true;
    };
  }, [token, attempt]);

  // A visitor gets the whole product with sample notes.
  if (!token) return <DemoApp onLoggedIn={handleLoggedIn} endedBecause={ended?.key === key ? ended.reason : ''} />;

  // A token in storage isn't proof of a live session: it may have expired.
  // Until /auth/me answers, show no notes at all.
  if (!user) {
    return (
      <SolidifyShell waitingCount={0}>
        <ReadingPage title="Today" hasHeading={false}>
          {meError ? (
            <>
              <LoadProblem error={meError} onTryAgain={() => setAttempt((count) => count + 1)} />
              <div>
                <Button onClick={handleLogout}>Sign out</Button>
              </div>
            </>
          ) : (
            <p role="status">Loading your notes…</p>
          )}
        </ReadingPage>
      </SolidifyShell>
    );
  }

  // key: another person starts with an empty page.
  return <SignedInApp key={user.id} token={token} user={user} onNewTokens={handleLoggedIn} onSignOut={handleLogout} />;
}

export default App;
