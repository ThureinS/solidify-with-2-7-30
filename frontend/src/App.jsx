import { useEffect, useState } from 'react';
import {
  getMe,
  logout,
  getRefreshToken,
  storeRefreshToken,
  clearRefreshToken,
  setAuthHandlers,
} from './api';
import LoadProblem from './components/LoadProblem';
import ReadingPage from './components/ReadingPage';
import SolidifyShell from './components/SolidifyShell';
import DemoApp from './DemoApp';
import SignedInApp from './SignedInApp';

const TOKEN_KEY = 'token';

function App() {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(null);
  // Set when /auth/me failed for another reason than the session (server down,
  // offline), so the page can offer to try again. A new attempt asks again.
  const [meError, setMeError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  // Also used by login and change-password, both of which hand back a fresh
  // { accessToken, refreshToken } pair the same way a token refresh does.
  function handleLoggedIn(accessToken, refreshToken) {
    localStorage.setItem(TOKEN_KEY, accessToken);
    if (refreshToken) storeRefreshToken(refreshToken);
    setMeError(null);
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

  // Re-registered every render (cheap: two variable assignments) rather than
  // once in a useEffect, so api.js's single-flight refresh always calls the
  // current closures instead of ones captured stale from an earlier render.
  setAuthHandlers({ onTokensRefreshed: handleLoggedIn, onAuthExpired: handleLogout });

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
  if (!token) return <DemoApp onLoggedIn={handleLoggedIn} />;

  // A token in storage isn't proof of a live session: it may have expired.
  // Until /auth/me answers, show no notes at all.
  if (!user) {
    return (
      <SolidifyShell waitingCount={0}>
        <ReadingPage title="Today">
          {meError ? (
            <>
              <LoadProblem error={meError} onTryAgain={() => setAttempt((count) => count + 1)} />
              <div>
                <button type="button" className="button" onClick={handleLogout}>
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <p role="status">Loading your notes…</p>
          )}
        </ReadingPage>
      </SolidifyShell>
    );
  }

  return <SignedInApp token={token} user={user} onNewTokens={handleLoggedIn} onSignOut={handleLogout} />;
}

export default App;
