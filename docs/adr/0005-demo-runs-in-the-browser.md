# The demo runs in the browser, with the same pages as the real app

A visitor should be able to answer a question within seconds, without an account. The demo of [ADR 0004](./0004-demo-link-uses-a-fixed-fake-account.md) could not do that: it shows one shared account, so it has to be read-only. Three ways:

- **Let visitors write to the shared account.** Against it: they would see each other's answers, and anyone could write anything on a public page.
- **Make a throw-away account per visitor.** Against it: rows to clean up, a limit against abuse, and a wait for the database before the first question.
- **Keep the demo in the browser.** No request, no wait, nothing to protect. The price: the browser needs its own copy of the date rules.

Decided: **the demo runs only in the browser.** The sample notes are marked as samples, and a refresh resets them. `frontend/src/review/schedule.js` and `fsrs.js` hold the copy of the rules. `tests/demoSchedule.test.js` compares it with the rules of the server, so a change on one side alone fails.

The signed-in app uses the same pages and the same copy: it shows the next card at once and sends the answer after that. What the server saves is what counts.

ADR 0004 stays true for the API: `/api/v1/demo` still serves the fixed account and still refuses every write. The front end does not use it any more.
