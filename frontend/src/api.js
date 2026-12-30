import { todayLocal } from './dates';

export { todayLocal };

const BASE_URL = import.meta.env.VITE_API_URL;
export const TOKEN_KEY = 'token';
const REFRESH_TOKEN_KEY = 'refreshToken';
const SESSION_ENDED = 'Your session has ended. Sign in again to see your notes.';

// api.js owns the refresh token in storage: it's the only code that needs to
// read it (to refresh) or write it (after login/rotation/change-password).
export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function storeRefreshToken(refreshToken) {
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
}

export function clearRefreshToken() {
  localStorage.removeItem(REFRESH_TOKEN_KEY);
}

// App.jsx registers these so this module can hand back a refreshed access token
// (same shape as a successful login) or end the session, without importing
// App.jsx itself. onSessionEnd gets the reason, for the person to read.
let onTokensRefreshed = () => {};
let onSessionEnd = () => {};

export function setAuthHandlers(handlers) {
  onTokensRefreshed = handlers.onTokensRefreshed;
  onSessionEnd = handlers.onSessionEnd;
}

// Whose access token it is. The middle part of a JWT is readable JSON.
export function userIdOf(token) {
  try {
    return JSON.parse(atob(token.split('.')[1].replaceAll('-', '+').replaceAll('_', '/'))).userId;
  } catch {
    return null;
  }
}

function errorOf(res, data) {
  const err = new Error(data?.error?.message || `Request failed (${res.status})`);
  err.status = res.status; // so callers can tell 401/403 from a 5xx/network blip
  err.code = data?.error?.code;
  return err;
}

function endSession(reason) {
  onSessionEnd(reason);
  const err = new Error(reason);
  err.status = 401;
  return err;
}

// Asks for new tokens. Only a clear "no" from the server (401) ends the
// session. After a lost connection, a 429 or a 500 the old refresh token is
// still good, so the person stays signed in and can try again.
async function askForNewTokens(oldToken) {
  // Another tab, or a request just before this one, may have done it already.
  const newestToken = localStorage.getItem(TOKEN_KEY);
  if (newestToken && newestToken !== oldToken) {
    // Never send this request as somebody else, who signed in in another tab.
    if (userIdOf(newestToken) !== userIdOf(oldToken)) throw new Error('Another person signed in');
    onTokensRefreshed(newestToken);
    return newestToken;
  }

  const refreshToken = getRefreshToken();
  if (!refreshToken) throw endSession(SESSION_ENDED);
  const res = await fetch(`${BASE_URL}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken }),
  });
  const data = await res.json();
  // Signed out, or signed in as somebody else, while we waited: this answer
  // must not bring the old session back, nor end the new one.
  if (getRefreshToken() !== refreshToken) {
    if (res.ok) logout(data.refreshToken).catch(() => {});
    throw new Error('The session changed');
  }
  if (res.status === 401) throw endSession(SESSION_ENDED);
  if (!res.ok) throw errorOf(res, data);
  onTokensRefreshed(data.accessToken, data.refreshToken);
  return data.accessToken;
}

// Only one refresh at a time: two would both send the same refresh token, and
// the server takes the second one for a stolen token and ends the session. See
// developer-handover.md §12b. refreshPromise does this inside one tab, the lock
// of the browser between all tabs.
let refreshPromise = null;

function refreshAccessToken(oldToken) {
  if (refreshPromise) return refreshPromise;
  const ask = () => askForNewTokens(oldToken);
  refreshPromise = (navigator.locks ? navigator.locks.request('solidify-refresh', ask) : ask()).finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

async function request(path, { token, retry = true, ...options } = {}) {
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  const data = res.status === 204 ? null : await res.json();
  if (res.ok) return data;

  const err = errorOf(res, data);
  if (token && err.code === 'ACCOUNT_SUSPENDED') {
    onSessionEnd('This account is suspended.');
    throw err;
  }
  // A 401 on an authenticated call means the access token expired (or was
  // otherwise invalidated) -- try one silent refresh-and-retry before
  // surfacing it. Not for a wrong current password: the token is fine there.
  // `retry: false` on the retried call stops this from looping if the fresh
  // token somehow 401s again.
  if (res.status === 401 && token && retry && err.code !== 'INVALID_CREDENTIALS') {
    const newToken = await refreshAccessToken(token);
    return request(path, { ...options, token: newToken, retry: false });
  }
  throw err;
}

export function register(email, password) {
  return request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) });
}

// Returns { accessToken, refreshToken }.
export function login(email, password) {
  return request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
}

// Best-effort: revokes the refresh token server-side. No `token` param, since
// the refresh token itself is the credential this route needs.
export function logout(refreshToken) {
  return request('/auth/logout', { method: 'POST', body: JSON.stringify({ refreshToken }) });
}

export function createItem(token, { text, question }) {
  return request('/items', {
    token,
    method: 'POST',
    body: JSON.stringify({ text, question, date: todayLocal() }),
  });
}

export function getDueItems(token) {
  return request(`/items/due?date=${todayLocal()}`, { token });
}

// How many notes wait on each day after today: { days: [{ date, count }] }.
export function getUpcomingDays(token) {
  return request(`/items/upcoming?date=${todayLocal()}`, { token });
}

export function getReviewHistory(token, year) {
  return request(`/items/review-history?year=${year}`, { token });
}

// status: 'active', 'archived' or 'all'. due: only the notes of this date.
// q: only the notes with these words.
export function listItems(token, { status, due, q, page = 1, limit }) {
  const params = new URLSearchParams({ status, page, limit });
  if (due) params.set('due', due);
  if (q) params.set('q', q);
  return request(`/items?${params}`, { token });
}

export function getItem(token, itemId) {
  return request(`/items/${itemId}`, { token });
}

// changes: { text, question }, or one of them.
export function updateItem(token, itemId, changes) {
  return request(`/items/${itemId}`, { token, method: 'PATCH', body: JSON.stringify(changes) });
}

// Soft delete on the backend; returns 204 -> request() resolves to null.
export function deleteItem(token, itemId) {
  return request(`/items/${itemId}`, { token, method: 'DELETE' });
}

// Undo of a delete.
export function restoreItem(token, itemId) {
  return request(`/items/${itemId}/restore`, { token, method: 'POST' });
}

// Undo of the last answer, skip, reset or change of mode. One step only.
export function undoItem(token, itemId) {
  return request(`/items/${itemId}/undo`, { token, method: 'POST' });
}

// Wipes progress back to the item's own mode's start-of-life state (review
// history stays -- only stage/stability reset). finalIntervalDays is never
// sent: the create form doesn't expose it, so there's nothing to carry.
export function resetItem(token, itemId) {
  return request(`/items/${itemId}/reset`, {
    token,
    method: 'POST',
    body: JSON.stringify({ date: todayLocal() }),
  });
}

// Always a full reset onto the *new* mode's start-of-life state (CONTEXT.md
// -- never a converted carry-over). Same finalIntervalDays omission as
// resetItem: switching to Fixed keeps whatever the item already had.
export function switchItemMode(token, itemId, mode) {
  return request(`/items/${itemId}/mode`, {
    token,
    method: 'POST',
    body: JSON.stringify({ mode, date: todayLocal() }),
  });
}

// grade: 'GOOD' (remembered) or 'AGAIN' (forgot).
export function reviewItem(token, itemId, grade) {
  return request(`/items/${itemId}/review`, {
    token,
    method: 'POST',
    body: JSON.stringify({ date: todayLocal(), grade }),
  });
}

export function skipItem(token, itemId) {
  return request(`/items/${itemId}/skip`, {
    token,
    method: 'POST',
    body: JSON.stringify({ date: todayLocal() }),
  });
}

export function getStats(token) {
  return request(`/items/stats?date=${todayLocal()}`, { token });
}

// --- Current user + admin ---

// How the client learns its own role/id. Same user shape as the admin list.
export function getMe(token) {
  return request('/auth/me', { token });
}

// Returns a fresh { accessToken, refreshToken } pair: the backend bumps
// tokenVersion and revokes existing refresh tokens on change, which
// invalidates the credentials used to make this very request too.
export function changePassword(token, currentPassword, newPassword) {
  return request('/auth/change-password', {
    token,
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword }),
  });
}

// limit is omitted -- the backend defaults to 20, matching listItems.
// search: a part of the email.
export function listUsers(token, { page = 1, search = '' } = {}) {
  const query = new URLSearchParams({ page });
  if (search) query.set('q', search);
  return request(`/admin/users?${query}`, { token });
}

// GET /export returns JSON { user, items } (not a file stream), so request()
// parses it like any other call; the component turns that object into a Blob
// download. includeDeleted is sent as the literal string 'true'/'false' the
// backend enum expects.
export function exportData(token, includeDeleted = false) {
  return request(`/export?includeDeleted=${includeDeleted}`, { token });
}

// suspend/unsuspend return 204 -> request() resolves to null, like deleteItem.
export function suspendUser(token, userId) {
  return request(`/admin/users/${userId}/suspend`, { token, method: 'POST' });
}

export function unsuspendUser(token, userId) {
  return request(`/admin/users/${userId}/unsuspend`, { token, method: 'POST' });
}
