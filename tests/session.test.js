import { beforeEach, describe, expect, it, vi } from 'vitest';
import { changePassword, getItem, setAuthHandlers } from '../frontend/src/api.js';

// The session in the browser: what happens when the access token is too old.
const tokenOf = (userId, version) => `x.${btoa(JSON.stringify({ userId, version }))}.y`;
const OLD = tokenOf('one', 1);
const NEW = tokenOf('one', 2);
const answer = (status, body) => ({ status, ok: status < 400, json: async () => body });
const problem = (status, code) => answer(status, { error: { message: code, code } });

let store;
let onTokensRefreshed;
let onSessionEnd;
// refresh: the answer of /auth/refresh. Every other request works only with NEW.
function server({ refresh }) {
  const fetch = vi.fn(async (url, { headers }) => {
    if (url.endsWith('/auth/refresh')) return refresh;
    return headers.Authorization === `Bearer ${NEW}` ? answer(200, { id: 'a' }) : problem(401, 'INVALID_TOKEN');
  });
  vi.stubGlobal('fetch', fetch);
  return () => fetch.mock.calls.filter(([url]) => url.endsWith('/auth/refresh')).length;
}

beforeEach(() => {
  store = { token: OLD, refreshToken: 'r1' };
  vi.stubGlobal('localStorage', {
    getItem: (key) => store[key] ?? null,
    setItem: (key, value) => (store[key] = value),
    removeItem: (key) => delete store[key],
  });
  onTokensRefreshed = vi.fn((token) => (store.token = token));
  onSessionEnd = vi.fn();
  setAuthHandlers({ onTokensRefreshed, onSessionEnd });
});

describe('an access token that is too old', () => {
  it('is replaced once for two requests at the same time', async () => {
    const refreshes = server({ refresh: answer(200, { accessToken: NEW, refreshToken: 'r2' }) });
    await Promise.all([getItem(OLD, 'a'), getItem(OLD, 'b')]);
    expect(refreshes()).toBe(1);
    expect(onTokensRefreshed).toHaveBeenCalledWith(NEW, 'r2');
  });

  it('ends the session only when the server says no', async () => {
    server({ refresh: problem(429, 'RATE_LIMITED') });
    await expect(getItem(OLD, 'a')).rejects.toMatchObject({ status: 429 });
    expect(onSessionEnd).not.toHaveBeenCalled();

    server({ refresh: problem(401, 'INVALID_REFRESH_TOKEN') });
    await expect(getItem(OLD, 'a')).rejects.toMatchObject({ status: 401 });
    expect(onSessionEnd).toHaveBeenCalledOnce();
  });

  it('uses the token that another tab already got', async () => {
    const refreshes = server({ refresh: problem(401, 'INVALID_REFRESH_TOKEN') });
    store.token = NEW;
    await expect(getItem(OLD, 'a')).resolves.toEqual({ id: 'a' });
    expect(refreshes()).toBe(0);
  });

  it('does not bring the session back after a sign-out in the meantime', async () => {
    let answerNow;
    const refresh = new Promise((resolve) => (answerNow = resolve));
    server({ refresh });
    const request = getItem(OLD, 'a');
    await vi.waitFor(() => expect(fetch).toHaveBeenCalledTimes(2)); // the refresh is on its way
    store = {};
    answerNow(answer(200, { accessToken: NEW, refreshToken: 'r2' }));
    await expect(request).rejects.toThrow();
    expect(onTokensRefreshed).not.toHaveBeenCalled();
    // The new token is given back, so nobody can use it.
    expect(fetch).toHaveBeenLastCalledWith(
      expect.stringMatching(/logout$/),
      expect.objectContaining({ body: JSON.stringify({ refreshToken: 'r2' }) }),
    );
  });

  it('is never replaced by the token of another person', async () => {
    server({ refresh: answer(200, {}) });
    store.token = tokenOf('two', 1);
    await expect(getItem(OLD, 'a')).rejects.toThrow();
    expect(onTokensRefreshed).not.toHaveBeenCalled();
  });
});

it('a wrong current password does not ask for a new token', async () => {
  const fetch = vi.fn(async () => problem(401, 'INVALID_CREDENTIALS'));
  vi.stubGlobal('fetch', fetch);
  await expect(changePassword(OLD, 'wrong', 'Test5678')).rejects.toMatchObject({ status: 401 });
  expect(fetch).toHaveBeenCalledOnce();
});
