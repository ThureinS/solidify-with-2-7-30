// The notes that were forgotten today and wait for a second try. The server
// already moved them to a later day, so only this browser knows about them.
// They are kept for one day.
const keyOf = (userId) => `forgottenToday:${userId}`;

export function readForgotten(userId, today) {
  try {
    const saved = JSON.parse(localStorage.getItem(keyOf(userId)));
    return saved?.date === today ? saved.ids : [];
  } catch {
    return []; // changed by hand, or no storage: then nothing is asked again
  }
}

export function saveForgotten(userId, today, ids) {
  localStorage.setItem(keyOf(userId), JSON.stringify({ date: today, ids }));
}
