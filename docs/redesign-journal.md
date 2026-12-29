# Redesign journal

What Claude did on the branch `redesign`, when, and why, in the order it happened. It is for Thurein, to study the process later. The older story of the app is in `implementation-journey.md`; the big decisions are in `docs/adr/`.

Each entry has the same parts:

- **Did**: the change, and the commit. `git show <commit>` shows the code.
- **Why**: the reason, and what was not chosen.
- **Checked**: how we know that it works, and what nobody has checked yet.
- **Went wrong**: mistakes and surprises.
- **Explain it yourself**: questions to answer before you go on.

The entries up to 2026-12-30 01:14 were written afterwards, from the commits and the working notes. From the entry "No Vercel deployments" on, each entry is written together with its change.

## The process in one look

| Step | When | Result |
|---|---|---|
| Review the old app | 2026-12-25 | A list of what works and what is weak |
| Research and mockups | 2026-12-25 to 12-29 | Three rounds of mockups, one design chosen |
| Build plan | 2026-12-29 | Seven milestones, approved before any app code |
| Milestones 1 and 2 | 2026-12-29, 20:10 to 22:40 | All pages, on sample notes only |
| Milestone 3 | 2026-12-29, 22:45 | Database and API |
| Milestone 4 | 2026-12-29, 22:56 to 23:19 | The pages use the API |
| Milestone 5 | 2026-12-30, 01:14 | Browser tests, CI, documents |
| Milestone 6 | next | Launch |

The times are the times of the commits. The order has a reason: the look and the flow were tried on sample notes first, because a change there costs minutes. A database change after launch costs much more, so it came when the pages had shown what they need.

## 2026-12-25 to 12-29: Review, research, mockups

**Did**
- Took pictures of the old app on a desktop and a phone and wrote down what is weak. The main points: a visitor could not review anything in the demo, the answer was already visible in the list, and the 2, 7, 30 idea was one line of small grey text.
- Made three mockups, then five, then one that combines the best parts. All were small web pages that could be clicked, not pictures.

**Why**
- The first three were rejected mostly for the review itself: words were covered with bars, so a person could not know what to recall. That is a problem of the flow, not of the colours. The answer was a **question** for each note.
- The chosen design joins the card of one mockup with the calendar of another. One green ("Mint") won over red, because lists were hard to read on red.

**Explain it yourself**
1. Why is "recall the answer, then look" better for learning than reading the note again?
2. Why did a comment about the design lead to a new column in the database?

## 2026-12-29: The build plan

**Did**
- Sorted every part of the mockup into three groups: front end only, API without a database change, database and API. Then seven milestones, each with a "done when".
- Made the branch `redesign` from `main`, in its own folder (a git worktree).

**Why**
- The groups show the risk. Only two things needed the database: the question, and the state for undo.
- A worktree lets two branches be open at once. The TypeScript work on `ts-migration` stayed as it was.

**Explain it yourself**
1. What is the difference between a git branch and a git worktree?
2. Why is "done when" written before the work, not after it?

## 2026-12-29, 20:10: Milestone 1, Today with a demo (`2a238ca`)

**Did**
- A visitor who opens the site gets the Today page with sample notes and can answer them without an account.
- All state changes go through one reducer. The date rules have a copy in the browser.

**Why**
- The demo runs in the browser because a shared account would have to be read-only (ADR 0005).
- The price is a second copy of the date rules. `tests/demoSchedule.test.js` compares it with the server, so the two cannot drift apart unseen.
- All new CSS started at `.solidify`, so the old signed-in pages kept their look until their turn came.

**Checked**: unit tests, lint, build, and a script that clicked everything at seven window sizes.

**Explain it yourself**
1. What does a reducer get, and what does it return? Why does that make undo simple?
2. What would happen to a visitor if only the server's date rule changed, and no test compared the two?

## 2026-12-29, 20:19: Milestone 2, the other pages (`e4982da`)

**Did**
- All notes with search, one note, Add a note, Calendar, How it works, Create account, Sign in. Still on sample notes.
- Then five commits with Thurein's comments, `5007acc` to `756a77e`: the red pocket on a note, only the Mint colours, more room, shorter texts, a bigger title on Today.

**Why**
- A note opens in a pocket with a tab because "remove the underline, add an arrow" looked careless.
- The gaps on Today never shrink. A low window scrolls a little instead of pressing everything together.

**Went wrong**
- An unknown address crashed the app for a visitor. The page script found it.
- The first texts were too long: some sentences took 3 to 5 lines on a phone.

**Explain it yourself**
1. Why does search live above the page (in `DemoApp`) and not inside `AllNotesPage`? Think of the back button.
2. What does an underline tell a person, and when does a control not need one?

## 2026-12-29, 22:45: Milestone 3, database and API (`0512d34`)

**Did**
- One migration with two columns: `items.question` and `items.undoState`. Both can be empty.
- A 2-7-30 note now takes `GOOD` or `AGAIN`. New: undo, restore, the number of notes per coming day, search, and a filter by day.
- `npm run test:db` runs the real API on a real Postgres.

**Why**
- Columns that can be empty do not change any existing row, and the old code keeps working. So the migration can go to the live database **before** the new code does.
- A forgotten note starts again at 2 days (ADR 0006).
- `undoState` holds the state before the last action and the id of the review it made. Undo puts the state back and deletes that review in one transaction, so it is never half done.
- Old reviews have no grade. They say "answered", never "remembered", because nobody asked.

**Checked**: 180 unit tests and 22 database tests, on a local database only.

**Explain it yourself**
1. Why can a new empty column go live before the code that uses it, and why not the other way round?
2. What could go wrong if undo were two separate queries and not one transaction?

## 2026-12-29, 22:56 to 23:19: Milestone 4, signed-in pages (`c4cb99a`, `8a004ab`, `6d243f1`)

**Did**
- Seven text sizes in `rem` in place of 21 pixel values.
- The demo and the signed-in app share the same pages and one reducer. An answer changes the page at once; the request follows.
- Account, statistics and users in the new look. The old pages, Tailwind and Nivo are gone.

**Why**
- `rem` follows the text size in the browser's settings. Pixels do not.
- Not waiting for the server makes an answer feel instant. For this the requests go one after the other, and a failed one loads the real state again. Add and edit do wait, so typed text is not lost.
- Streaks and percentages were left out. The app cannot know how many notes were due in the past, so a rate would be invented (ADR 0003).

**Went wrong**
- A click on a link while the notes were still loading broke the whole page.
- Two accounts made at the same moment could be on two pages of the user list. The list had no fixed order; now it has one.

**Explain it yourself**
1. Why must the requests go one after the other? Think of an answer and its undo, sent quickly.
2. Why does a list that is split into pages need a fixed order?

## 2026-12-30, 01:14: Milestone 5, tests in a browser, CI, documents (`6aec376`, `3613848`)

**Did**
- 24 browser tests in `frontend/e2e/`, in Chromium and in WebKit (the engine of Safari), with axe on every page.
- CI has two jobs: `api` and `site`.
- README, manual, `docs/design-system.md`, ADR 0005 and 0006.

**Why**
- Unit tests cannot see a covered button or a missing name for a screen reader. A real browser can.
- The tests use the built front end and the real API, because that is what goes live.

**Checked**: 183 unit, 22 database, 24 browser tests; keyboard only; reduced motion; 200% zoom. Not checked: a real phone, Safari itself, VoiceOver.

**Went wrong**
- axe found controls whose spoken name did not contain the visible text. Somebody who says "click Allow again" would not have reached them.
- A question with one very long word stuck out of its card.

**Explain it yourself**
1. What can axe find, and what can only a person with VoiceOver find?
2. Why does CI start its own empty Postgres?

## 2026-12-30: No Vercel deployments for this branch

**Did**
- `git.deploymentEnabled` with `"redesign": false` in `vercel.json` (new, for the API project) and in `frontend/vercel.json`.
- Started this journal.

**Why**
- Vercel makes a preview of every branch that is pushed. A preview of the API uses the **live** database, which does not have the two new columns yet. The preview would fail, and a test there could change real data.
- Not chosen: a separate database for previews. It is the better answer for a team, but this branch needs no preview: the browser tests run in CI.
- Two files, because the API and the front end are two Vercel projects, each with its own root folder.
- Every branch that is not named keeps its default, so `main` still deploys.

**Checked**: the setting is in Vercel's documentation, and both files are valid JSON. Whether Vercel obeys it shows only at the first push.

**Explain it yourself**
1. Why is a preview that shares the live database more dangerous than no preview?
2. What would have to be true before previews can be turned on again?
