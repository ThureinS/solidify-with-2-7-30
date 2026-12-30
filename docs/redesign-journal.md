# Redesign journal

What Claude did on the branch `redesign`, when, and why, in the order it happened: the whole process, not only the code. It is for Thurein, to learn the project again from the start and to be able to repeat the process on another project. The older story of the app is in `implementation-journey.md`; the big decisions are in `docs/adr/`.

**What is exact and what is not.** The entries up to 2026-12-30 01:14 were written afterwards, from the commits and the working notes. The times are the times of the commits. The order of the small steps inside milestones 1 to 5 was not written down, so it is not told here. From the entry "No Vercel deployments" on, each entry is written together with its change.

## How to study with this

1. Read one entry. Stop at "Explain it yourself" and answer before you open the code.
2. Open the commit: `git show --stat <commit>` for the list of files, then `git show <commit> -- <file>` for one file.
3. See the app as it was at that point, in a folder of its own: `git worktree add ../solidify-look <commit>`, then `npm ci` in its `frontend` folder and `npm run dev`. Later `git worktree remove ../solidify-look`.
4. Change something small, guess which test fails, then run the tests.

Each entry has these parts, where there is something to say:

- **Question**: what had to be answered at this step.
- **Did**: the change, and the commit.
- **Why**: the reason, and what was not chosen.
- **Checked**: how we know that it works, and what nobody has checked yet.
- **Went wrong**: mistakes and surprises.
- **Explain it yourself**: questions for you.

## The process in one look

| Step | When | Question | Result |
|---|---|---|---|
| 1. Review the old app | 2026-12-25 | What is weak, and for whom? | A list of nine points |
| 2. Research | 2026-12-25 | What is known about reviewing and stopping? | Rules for the design |
| 3. First three mockups | 2026-12-25 | Which idea explains 2-7-30? | None chosen, but the real problem was found |
| 4. The review flow | 2026-12-29 | How does a person recall a note? | One question, two answers |
| 5. Five more mockups | 2026-12-29 | Which look carries this flow? | Four liked |
| 6. One combined design | 2026-12-29 | Combine, or make modes? | Approved after three rounds of comments |
| 7. Build plan | 2026-12-29 | What is risky, and in which order? | Seven milestones |
| 8. Milestones 1 and 2 | 12-29, 20:10 to 22:40 | Does it work as a real app? | All pages, on sample notes |
| 9. Milestone 3 | 12-29, 22:45 | What must the server know? | Database and API |
| 10. Milestone 4 | 12-29, 22:56 to 23:19 | Does it work with real accounts? | The pages use the API |
| 11. Milestone 5 | 12-30, 01:14 | How do we know, and keep knowing? | Browser tests, CI, documents |
| 12. Milestone 6 | next | How does it go live without breaking? | Launch |

**The idea behind the order: answer the cheap questions first.** A mockup is easy to change, a page on sample notes is a little harder, and a live database with people's notes is the hardest. So each step answers one question with the cheapest thing that can answer it, and the next step starts only after that answer.

## Step 1, 2026-12-25: Review the old app

**Question**: what does a person who opens the site for the first time see, and what can they do?

**Did**
- Took pictures of the pages at 1440 and 390 pixels wide, with a script, so the same pictures could be taken again later.
- Wrote down what works, not only what is weak: clear words, no sideways scroll, a public demo, a memory curve.

**What was weak, the points that shaped everything after**
- The first page was a sign-in card. The demo was a small link at the bottom.
- The demo was read-only. A visitor could never do the one thing the app is for.
- There was no moment of recall: the whole note stood in the list, and "Review" was one click.
- The idea, 2, 7 and 30 days, was one line of small grey text.
- The sample data looked old: notes up to 74 days late, in red.

**Why start here**: a list of facts about the old app gives every later choice something to answer to. "It looks old" does not.

**Explain it yourself**
1. Which of the five points are about the look, and which are about what the app does?
2. Why write down what works before a redesign?

## Step 2, 2026-12-25: Research

**Question**: what is measured about reviewing, and what is only opinion?

**Did**: searched four subjects and marked every finding as evidence or as opinion. For many papers only the search result was read, not the paper, so treat them as leads.

| Finding | What it changed in the app |
|---|---|
| Recalling helps. Reading a note again adds little ([Karpicke and Roediger 2008](https://pubmed.ncbi.nlm.nih.gov/18276894/)) | The note is hidden until the person has tried |
| Typing or saying the answer is a little better than thinking it ([meta-analysis](https://link.springer.com/article/10.1007/s10648-025-10040-4)) | A field for the answer, but not required |
| A visibly broken streak makes people use an app less ([seven studies](https://udspace.udel.edu/items/42ce576b-8e1f-429a-8541-e29e48dbcfbb)) | No streak, no red pile of late notes |
| Login walls annoy people ([NN/g](https://www.nngroup.com/articles/login-walls/)) | The first page is a real review, without an account |
| Anki shows the next date on each answer button ([manual](https://docs.ankiweb.net/studying.html)) | A person sees the day a note goes to before pressing |
| No study of 2-7-30 itself was found | The site never says "proven" |

**Explain it yourself**
1. What is the difference between "spacing works" and "2, 7 and 30 are the best days"? Which one may the site say?
2. Take one row of the table. What would the app look like if the finding were the opposite?

## Step 3, 2026-12-25: The first three mockups, none chosen

**Did**: three small web pages that could be clicked, each with one strong idea: Gaps (fewer words shown at each return), Jump (a timeline to scale), Curve (the memory curve as the page).

**What came back** (2026-12-29): the look of Jump was liked. Curve was too noisy and too complex. And the main point: in the covered notes a person could not know what to recall, and there was no way to learn a forgotten note again on the same day.

**Went wrong**
- The research step had said: cover part of the note, then no new field and no database change is needed. That was the cheap answer, and it was wrong. "Docker" and eight black bars ask nothing.
- An earlier advice was to use lighter bars. It would have repaired the picture and kept the problem.

**Why this step still paid**: the mistake cost some mockups. After a build it would have cost the database, the API and the pages.

**Explain it yourself**
1. The comment was about a picture. Why was the answer not a better picture?
2. How do you notice that you are repairing the look of a wrong idea?

## Step 4, 2026-12-29: The review flow

**Did**: first only a sketch of the flow, without a design: question, "Show my note", "I remembered it" or "I forgot it", next note. When the sketch was clear, one mockup was built on it.

**Decided here**
- A note gets a **question**. An old note without one is shown to read, with a link to write one.
- Two answers in place of four grades. For adaptive notes they stand for Good and Again.
- A forgotten note is asked once more on the same day, and starts again at 2 days.
- Every action can be undone.

**Price**: writing a good question is work for the person. This is known and not solved.

**Explain it yourself**
1. Which of the four decisions need the server, and which only the browser?
2. Why sketch the flow without colours?

## Step 5, 2026-12-29: Five more mockups

**Did**: looked at ten known apps, then five mockups with the same flow and the same shared engine, so only the look and the arrangement differed: Cards, Garden, Talk, Calendar, Focus.

**What came back**: four were liked, none won. The useful part was the detail: three presses for each note are too many; the history covers only a month; the strong colour in the calendar looks like a warning; in the garden a person cannot see the progress.

**What the code showed**: each comment was checked in the mockup before an answer. For example, the calendar drew at most 6 dots a day, so 40 notes looked like 6.

**Explain it yourself**
1. Why keep the flow the same in all five?
2. What does "I like all four" tell you, and what do you ask next?

## Step 6, 2026-12-29: One combined design

**Question**: combine the four, or make them modes to choose from?

**Decided**: one design on the base of Cards. The reason was not written down at the time. The likely one: every mode has to be built and tested again, and a new visitor would have to choose before understanding the app. What was taken, and from where:

| Part | From | Change |
|---|---|---|
| The deck and the pockets | Cards | The pockets became the coming days |
| The field for the answer | Talk | Not required, not saved |
| Past and future in one calendar | Calendar | Numbers in place of dots |
| The plants | Garden | Left out: a second picture for the same thing as the pockets |

- Two presses for each note in place of three: the answer brings the next card at once.
- **Three rounds of small comments** followed: the menu, the space between card and pockets, the bar at the bottom of a phone, which colour means remembered and which forgot.
- Two open choices were shown side by side as pictures (the layout of "Add a note", the number in the calendar), so a decision took one look.
- First two colour sets, red and Mint. Mint was chosen; red left the app in milestone 2.

**Checked**: a script clicked the whole mockup at seven window sizes and measured contrast; axe found 0 problems. Not checked: people who do not know the app.

**Went wrong**: the colours of the two answer buttons were the wrong way round. "Forgot" turned green under the pointer, and "Remembered" red.

**Explain it yourself**
1. Why is "take the best of each" dangerous, and what kept it under control here? Look at the plants.
2. Why test a mockup that will be thrown away?

## Step 7, 2026-12-29: The build plan

**Question**: which part can break something that people already use?

**Did**
- Sorted every part of the design into three groups: front end only, API without a database change, database and API. Then seven milestones, each with a "done when".
- Made the branch `redesign` from `main`, in its own folder (a git worktree).
- Decided what goes: day streak, daily goal, percentages. And what stays: export, password, users, statistics, the memory curve.
- Decided who writes: Claude writes the code, and Thurein studies it afterwards. So the code has to stay simple, and the reasons have to be written down.

**Why**
- The groups show the risk. Only two things needed the database: the question, and the state for undo.
- A worktree lets two branches be open at once. The TypeScript work on `ts-migration` stayed as it was.
- TypeScript waits until the redesign is on `main`. Both change the same files, so doing them together would mean conflicts.

**Explain it yourself**
1. What is the difference between a git branch and a git worktree?
2. Why is "done when" written before the work, not after it?
3. Take one feature, for example search. Which files on which side does it need?

## 2026-12-29, 20:10: Milestone 1, Today with a demo (`2a238ca`)

**Did**
- A visitor who opens the site gets the Today page with sample notes and can answer them without an account.
- All state changes go through one reducer. The date rules have a copy in the browser.

**Why**
- The demo runs in the browser because a shared account would have to be read-only (ADR 0005).
- The price is a second copy of the date rules. `tests/demoSchedule.test.js` compares it with the server, so the two cannot drift apart unseen.
- All new CSS started at `.solidify`, so the old signed-in pages kept their look until their turn came.

**Checked**: unit tests, lint, build, and a script that clicked everything at seven window sizes.

**Read in this order**: in `frontend/src/`: `dates.js`, `demo/schedule.js`, `demo/reviewReducer.js`, `components/ReviewCard.jsx`, `pages/TodayPage.jsx`, `DemoApp.jsx`. That is from the rules to the screen. The files in `demo/` with the rules moved to `review/` in milestone 4.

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
- A forgotten note could also stay on its step or go one step back. ADR 0006 tells why not.
- `undoState` holds the state before the last action and the id of the review it made. Undo puts the state back and deletes that review in one transaction, so it is never half done.
- Old reviews have no grade. They say "answered", never "remembered", because nobody asked.

**Follow one request**: an answer on the Today page goes through
`routes/items.routes.js` (which address) → `controllers/items.controller.js` (reads the request) → `services/items.service.js`, `reviewItem` (finds the note, only the person's own) → `services/schedule.service.js`, `applyReview` (the next date, no database) → `saveReview` (review and note in one transaction).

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

**Follow one click**: `act()` in `signedIn/useNotes.js` does two things. It gives the action to the reducer, so the page changes now. And it puts the request from `signedIn/serverCalls.js` in a queue. When a request fails, the queue stops and the notes are loaded again.

**Checked**: scripts that used the real API on this computer, on a desktop and a phone size. After a suspended account the database was read too, not only the screen.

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
- axe found controls whose spoken name did not contain the visible text. A person who controls the computer by voice says the text they see, and that can then fail.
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

## 2026-12-30, 01:29: The first push, and CI on GitHub

**Question**: does the branch work on a computer that is not ours, and does Vercel leave it alone?

**Did, in this order**
1. Looked for passwords and keys in all changes of the branch, because the repository is public. Only the made-up ones for tests are there.
2. Pushed `redesign` (15 commits, up to `80c7692`).
3. Asked GitHub for the deployments of that commit, and read the CI run.

**Checked**
- Vercel made no deployment. The setting from the last entry works.
- Both CI jobs passed at the first try: unit tests, database tests, lint, build and browser tests.

**Explain it yourself**
1. Why look for secrets before a push, and why is deleting one in the next commit not enough?
2. Tests passed on this computer. What can CI still find?

## 2026-12-30: Words of a search do not go into the log

**Question**: what does the server write down about a person?

**Did**: the request log shows the path without the part after "?".

**Why**: an automatic security check after the push pointed at the search. It sends the words in the address, `GET /items?q=...`, and the log printed the whole address. So words from private notes would have stood in the server's log.
- Not chosen: sending the search with POST. It keeps the words out of every address, but a search only reads, and GET says that.
- Still open: Vercel keeps its own request log, and that one was not looked at.

**Checked**: the test came first. It failed ("not to contain 'my-private-words'"), then the log was changed, then it passed. A test that has never failed proves little.

**Went wrong**: the log is older than the search. When milestone 3 put words from notes into an address for the first time, nobody asked who else reads addresses.

**Explain it yourself**
1. Where else can an address end up, besides this log?
2. Why write the test before the fix?

## 2026-12-30: The launch, played through at home

**Question**: can the migration go live while people use the old version?

**Did, in this order**
1. Unpacked the live version (`main`) in a temporary folder, next to the new one.
2. A script made an empty local database with the old structure, started the old API and used every call of it.
3. It ran the migration **while the old API was running**, compared the existing rows before and after, and used every old call again.
4. It started the new API on the same data, then went back to the old one.
5. Wrote the steps down in `docs/launch-redesign.md`.

**Why**: the plan said "the old code keeps working with the new columns". That was a conclusion from reading the code. Now it was tried.

**Checked**: everything passed. A person who is signed in stays signed in. Not checked: Neon itself, which sits behind a pooler and falls asleep.

**Went wrong**: the first run showed 43 failures, all with "Missing Authorization header". The app was fine. The script expected a token from "register", and only "sign in" gives one. When everything fails with the same message, look at the test first.

**Explain it yourself**
1. Why database first and code second? What would a person see the other way round?
2. Going back means the old code, but not the old database. Why?

## 2026-12-30: Add a note on a phone at home

**Question**: can Thurein try the branch on a real phone, without a Vercel preview?

**Did, in this order**
1. Served the built pages to the home network and opened them by the address of the computer, `http://192.168...`, with the browser engine of an iPhone.
2. "Add a note" said "Not saved. The server did not answer", but the demo has no server.
3. The cause: `crypto.randomUUID()` in `DemoApp.jsx`. Browsers offer it only on `https` and on `localhost`. The note now gets its id from the time.
4. The browser tests did not start, because another project was using port 3100. The port can now be chosen: `E2E_API_PORT=3110 npm run test:e2e`.

**Why**: the live site has `https`, so visitors would not have met this. But the test on the phone would have failed for a reason that has nothing to do with the phone.

**Checked**: the same steps again, and the note stands in All notes. 183 unit, 23 database and 24 browser tests pass.

**Went wrong**: the message blamed the server. It is the text for every unknown error, and here it pointed the wrong way.

**Explain it yourself**
1. Why did no earlier test find this? Look at the address the tests use.
2. When is the time good enough as an id, and when is it not?

## 2026-12-30: The second push, and a person tries the demo

**Question**: is the branch ready for the launch?

**Did, in this order**
1. Pushed the last two commits, up to `02882ae`. Both CI jobs passed, and Vercel again made no deployment.
2. Built the pages and served them to the home network: `npm run build`, then `npm run preview -- --host --port 5182` in `frontend/`.
3. Thurein tried the demo on a real phone, in Safari and with VoiceOver, and found no problem. So no code changed.
4. Checked that `main` has no commit that `redesign` does not have. `main` can simply move forward to it, without a merge commit.
5. Ticked the part "Before" in `docs/launch-redesign.md`.

**Why**
- The browser tests use the engine of Safari, but not Safari itself, and axe does not listen. A person had to try these three.
- Before the migration and not after it: a problem found now costs nothing, because the live site has not changed.

**Checked**: by Thurein, by hand. Not written down: which phone and which versions. Not tried: the signed-in pages on a phone, because the demo has no account. They come with the checks on the live site.

**Went wrong**: nothing in the app. But the second push had no entry here until now, against the rule of this journal.

**Explain it yourself**
1. "Can move forward without a merge commit": what must be true about the two branches?
2. The demo worked on the phone. Which parts of the app does that not prove?

## 2026-12-30: The copy of the database would have deleted itself

**Question**: are the steps for the copy exact enough to follow in the Neon console?

**Did, in this order**
1. Read Neon's documentation about new branches before Thurein started with step 1.
2. Found that the console ticks "Automatically delete branch after: 1 day" for every new branch.
3. Wrote the exact choices into step 1 of `docs/launch-redesign.md`: name, parent, current data, no automatic deletion.

**Why**: the plan keeps the copy for a week. With the default, it would be gone after one day, without a warning at the moment we need it.
- Not chosen: 7 days in the same menu. Then the copy disappears by itself, also when a problem shows up on day 6. Deleting it stays a decision.

**Checked**: in the documentation only (Neon, "Branch expiration"). The console itself is Thurein's.

**Went wrong**: the first version of step 1 said only "make a branch". The rehearsal ran on a local Postgres, which has no such branches, so it could not find this.

**Explain it yourself**
1. What does a rehearsal at home not show about a service of another company?
2. A copy nobody can restore from is no copy. How would you check this one?

## 2026-12-30: Launch step 1, the copy of the live database

**Question**: what do we go back to if the migration damages data?

**Did, in this order**
1. Thurein signed in to Neon in the browser and asked Claude to do the clicks there.
2. Found the right project in `developer-handover.md`: `neon-coquelicot-leaf`. The account has four, and the names say little.
3. Made the branch `before-redesign` from `main`, with data and schema, and with Auto-delete "Never".
4. Looked at the list of branches: two, and none of them has a date in "Expires".
5. Changed step 2 of `docs/launch-redesign.md`: take the connection string of `main`, and compare the `ep-...` name before the migration.

**Why**
- After a new branch the console stays on that branch. "Connect" then gives the address of the copy. The migration would say "successfully applied", but on the copy: the live database stays old, and the copy is no longer a copy from before.
- A Neon branch shares the unchanged data with its parent, so it is ready in seconds and needs almost no space.

**Checked**: the list of branches in the console. Not checked: the rows inside the copy.

**Went wrong**: Neon's documentation speaks of a tick to remove; the console has a menu with "Never". The step now says what the console shows.

**Explain it yourself**
1. How can a migration be successful and still be wrong?
2. Why does `status` come before `deploy`? Name the two things it tells you.

## 2026-12-30: Launch step 2, the migration on the live database

**Question**: does the live database take the two new columns?

**Did, in this order**
1. Thurein copied the direct connection string of the branch `main` and gave it to the terminal with `read -s`. It stayed out of the chat and out of the history of the shell.
2. `prisma migrate status`: the address had the `ep-...` name of `main`, without `-pooler`, and exactly one migration was not applied.
3. Only then `prisma migrate deploy`: "All migrations have been successfully applied".
4. `unset` removed the string from the terminal.
5. The live page and `/api/v1/health` still answer.

**Why**
- `status` only reads. It is the last moment to find a wrong database or a wrong migration.
- Thurein runs it and not Claude, because the string opens the whole live database.
- `migrate deploy` and not `migrate dev`: `dev` is for a database at home and can offer to empty it.

**Checked**: the output of both commands. `/api/v1/health` does not ask the database, so it proves only that the API runs. Whether the old version still reads the notes is step 3.

**Went wrong**: nothing. The first try went through, although the database had been asleep.

**Explain it yourself**
1. Which of the two commands could you run ten times without a worry, and why?
2. What does a health check that never asks the database hide?

## 2026-12-30: Launch step 3, the old version on the new database

**Question**: did the migration disturb the version that people use now?

**Did**: Thurein signed in on the live site, which is still the old version, and looked at the old notes. All of them are there.

**Why**: between the migration and the new code there is a pause on purpose. If something is broken now, the cause can only be the migration. With both at once, there would be two suspects.

**Checked**: reading, by Thurein, on the live site. Writing with the old version was tried only in the rehearsal at home.

**Went wrong**: nothing.

**Explain it yourself**
1. Why is it useful to change only one thing at a time?
2. The old version does not know the two new columns. Why does it not fail when it reads a note?

## 2026-12-30, 01:57: Launch step 4, the redesign is live (`bf33c26`)

**Question**: does the new version work for a visitor on the real address?

**Did, in this order**
1. Compared the settings (environment variables) that the old and the new code read. The only new ones are for tests, so Vercel needed nothing.
2. Asked Thurein for a yes, because a push to `main` is the launch.
3. Pushed `redesign`, then the same commit to `main`: `git push origin redesign:main`. No merge commit, and no need to check out `main`.
4. Within a minute both Vercel projects said "Deployment has completed".
5. Ran the demo tests of `frontend/e2e/` against the live address, and one more test: open ten addresses directly, reload a note, and collect every error of the console and every failed request.
6. Asked the API whether it accepts requests from the live page (CORS), and whether it refuses a request without a sign-in.

**Why**
- The browser tests already existed. With another address they check the live site too, so there was little to write.
- Only the demo tests ran there. The signed-in tests empty an account and would write into the live database.

**Checked**: 20 tests pass, in Chromium on a desktop size and in WebKit on an iPhone size, with axe. No errors in the console, no failed request, and the demo sends nothing to the API. CI passes on `main`. Not checked here: everything after "Sign in". That is Thurein's part of step 5.

**Went wrong**: nothing on the site. CI on `main` finished only after Vercel had deployed. Vercel does not wait for it. It was safe this time, because the same code had passed on `redesign` before.

**Explain it yourself**
1. Vercel deploys without waiting for CI. When is that dangerous, and what did we do so that it was not?
2. Why must the signed-in tests never run against the live site?
3. What is CORS, and why does a page on one address need permission to call an API on another?

## 2026-12-30: The old icon in the browser tab

**Question**: Thurein sent a picture of the live site with the old notes in the new look. Is everything in it right?

**Did, in this order**
1. Looked at the whole picture, also at the browser around the page. The tab had a purple lightning, not the logo.
2. Found `frontend/public/favicon.svg`. It came with the very first React files (`f9aabb5`) and nobody had touched it since.
3. Drew the logo of `SolidifyShell.jsx` into that file, with its colours written out, because an icon cannot read the CSS of the page.
4. Cut away empty space around it. In a tab the icon is only 16 pixels wide.

**Why**: the icon is what a person looks for between twenty open tabs. It should be the same sign as on the page.
- Not chosen: a new, simpler icon. The logo can still be read at 16 pixels.
- Not done: an icon for the home screen of a phone. That needs a PNG, and nobody has asked for it.

**Checked**: drawn at 16, 32 and 64 pixels on two dark and two light backgrounds, in Chromium and WebKit. The build contains the new file.

**Went wrong**: every test and every picture of the redesign showed only the page. A browser test never sees the tab, so the old icon went live.

**Explain it yourself**
1. Which other parts of a site lie outside the page itself? Think of a link that somebody shares.
2. Why does the icon file repeat the colours of the CSS, and what must you remember when a colour changes?

## 2026-12-30: Launch step 5, the live site with an account

**Question**: does the new version also write to the live database without a problem?

**Did**: Thurein signed in on the live site, saw the old notes, added a note with a question, answered, used Undo, deleted a note and brought it back. Everything worked.

**Why**
- These are the actions that write into the two new columns: a question goes into `question`, and Undo needs `undoState`. So this is the real test of migration and code together.
- Thurein did it and not a script, because it is a real account with real data.

**Checked**: by hand, by Thurein. Not written down: whether the signed-in pages were also tried on a phone. So count that as not checked.

**Went wrong**: only the icon in the tab, see the entry before.

**What is left of the launch**: the part "After" in `docs/launch-redesign.md`. The copy of the database stays until 2027-01-06.

**Explain it yourself**
1. Which of these actions would have failed if the code had gone live before the migration?
2. Why keep the copy for a week, when every check has passed?

## 2026-12-30: The last push of the launch (`2b234b3`)

**Question**: are the new icon and the journal of the launch online?

**Did**: pushed `redesign`, then the same commit to `main`, after a yes from Thurein.

**Checked**: CI passes on `main`, and the live tab shows the logo.

**Went wrong**: the push itself had no entry in this journal. A push comes after its commit, so its entry can only be in the next one. This is it.

## 2026-12-30: Shared parts, and labels that move onto the frame

**Question**: Thurein wanted a last walk through the site before the video for the portfolio. Then: the next change should not be as hard as this redesign was. And a text field should show its label inside while it is empty, and on the frame when it has the focus or a text.

**Did, in this order**
1. Walked through the live demo with a script, on a desktop and a phone size: every page, answer, add, search, edit, delete, undo. No bug. Four weak places, see step 5.
2. Looked for what the pages repeat. Three forms had the same 30 lines for checking and sending. Every page wrote its own `<button className="button main">`. Five icons were copied into the pages.
3. Made one part for each in `src/ui`: `Button`, `Field`, `Sheet`, `Icon`, `ChoiceBar`, `Checkbox`, `Problem`, `ReadingPage`, and `useForm` for what every form does. The pages now say what they want, not how it looks.
4. Split the one CSS file of 1777 lines into eight. Several colours had two names, left from the time with two colour themes; now each has one.
5. The four weak places: "How it works" shows the path of a note with real dates and a curve to try; a shared link has a picture and a text; "Sign in" stands in the top bar; the calendar says "6 notes to answer" and not "0 notes answered".
6. Made the page `/design-system`, which shows every part.

**Why**
- The label moves with CSS only. `:placeholder-shown` tells the CSS that a field is empty, so React does not need to know.
- `useForm` holds the behaviour and `Field` the look. A form can use one without the other.
- The order of the CSS files is the order of the old file. With rules of equal weight the later one wins, so another order could change a page without a warning.
- The page `/design-system` uses the real parts. A drawing or a list would be out of date after the next change.
- Not chosen: a library of parts (it brings its own look and much more than eight parts), and Storybook (a second app to keep alive for one page of parts).
- Not chosen: parts for things that exist once, such as a day in the calendar.

**Checked**: 183 unit tests, lint, and 30 browser tests in two sizes with axe. Two of them are new: the label moves up and back, and a wrong field gets the focus and its message. Pictures at 320, 390, 768 and 1440 pixels. With an account on a local database: add, search, edit, change the password, download. Not checked: a real phone, Safari on a Mac, VoiceOver, and how a chat shows the shared link (it needs the live address).

**Went wrong**
- The check of the new password failed at first. The app was right: two test runs together made more sign-in requests than the API allows, and it answered 429.
- The label "Which question does it answer?" is too long for the line on a small phone. It is now "The question it answers".

**Explain it yourself**
1. How does the CSS know that a field is empty, and why does every field need a placeholder, even if it is only a space?
2. The label covers a piece of the frame. Why does its background have two colours, and where does the upper one come from?
3. What belongs in `src/ui`, and what in `src/components`? Where would you put a part that shows a date?
4. Why does `useForm` ignore a second press on "Save" instead of disabling the button?

## 2026-12-30: A manual QA before the push

**Question**: All tests were green. Is the site also good for a person who clicks fast, has two tabs open, uses big letters, or loses the connection? Thurein asked for this check before the push.

**Did, in this order**
1. Three subagents tried the local site in Brave, each with one role: a visitor with mouse and keyboard, a person with an account (and a stopped API), and someone who looks at the page for the first time. They only reported.
2. Fixed what they found. The heavy ones:
   - A double click on "Show my note" also pressed "Remembered", so a note was graded that nobody had read. A new card now takes no press for 0.4 seconds.
   - Every failed renewal of the session signed the person out, also a lost connection. Now only a clear "no" (401) from the server does.
   - Two tabs renewed the session at the same moment. The server took the second one for a thief and ended both. Now one tab asks and the others use its answer.
   - `Name@example.com` and `name@example.com` were two accounts.
   - "Create account" ran out of its frame between 1001 and 1140 px.
3. The smaller ones: a tab follows when another tab signs out or in; the page says why a session ended; a text in a form survives a lost connection and midnight; the calendar goes back to today when the picked day is empty; the focus returns after a question first; "back" does not open the form again; Burmese letters are not cut; text at 200 % works on a phone; high contrast of Windows.
4. Texts on the first page: the title is "Remember what you learned", the line below says how. "Review after 2, 7 and 30 days" did not say what the app is for.

**Why**
- The card compares two times instead of disabling the buttons: nothing flickers, and the focus stays.
- Between tabs we use a lock of the browser (`navigator.locks`). Not chosen: making the server accept an old refresh token for some seconds, because that weakens the check for a stolen one.
- Emails are saved in small letters from now on. Old rows stay as they are: signing in looks for the exact email first. So no migration of live data.
- When loading fails, the page is hidden and not removed. React keeps the state of a component only while it is on the page.

**Checked**: 189 unit tests (6 new, for the session), 25 with a database (2 new, for emails), lint, 34 browser tests (4 new) and scripts in Brave for the fixes. After the tests one CSS rule changed again (the small boxes 2, 7, 30 at 320 px); that was only looked at. Not checked: a real phone, Safari on a Mac, VoiceOver, a real password manager.

**Known, not changed**
- After "Forgot" the tab says 6 notes and the group "Today" in All notes 5: the forgotten note already has its next date.
- Deleting a note that was answered today lowers the number in the calendar only after a refresh.
- "Undo" after "Skip" does not bring back a typed answer.

**Went wrong**
- "7 days later" in "How it works" was reported as wrong. It is right: the days count from the last answer. A report has to be checked before the fix.
- The new code for the session had a hole, found by an automatic review after the push of `redesign`: someone who signed out while a new token was on its way was signed in again. Now the app looks once more after the wait, and gives the new token back.
- A fix for big letters made the boxes 2, 7, 30 too wide at 320 px. Only the second look at all sizes showed it.

**Explain it yourself**
1. Why did all tests pass while a double click graded a note?
2. What is the difference between "the server says no" and "the server did not answer", and why must the app treat them differently?
3. Why does the server end the session when it sees the same refresh token twice?
4. Why does a text in a form disappear when React removes the page, and not when CSS hides it?

## 2026-12-30: The QA fixes are live (`5a9f1a1`), and a forgotten picture

**Did, in this order**
1. Thurein said yes. Pushed `redesign`, waited for CI (API and browser tests green), then moved `main` forward to the same commit and pushed it. Vercel built both projects.
2. Opened all eight pages of the live site at 1440 and 390 px: no error, no sideways scroll. A double click does not answer a card any more. The API answers, and it says no to a wrong refresh token.
3. Looked at the picture of a shared link. It still had the old title "Review after 2, 7 and 30 days". Drew it again with `scripts/share-picture.mjs`.

**Checked**: only as a visitor. Nobody signed in on the live site, because tests stay on the local database.

**Went wrong**: the title was changed, but not the picture that shows it. No test compares the two. After a change of the first page, run the script for the picture.

**Explain it yourself**
1. Why does `main` move only after CI is green on `redesign`, when both have the same commit?
2. Which other things show a text of the page, but are not made from it by themselves?

## 2026-12-30: A second QA with an account, and five fixes

**Question**: Thurein asked if the QA had also been done signed in. A subagent had done that part, and the journal says little about the admin page. So: does everything also work for a user, an admin and a new account?

**Did, in this order**
1. Signed in on the local site in Brave with the accounts of `prisma/seed.js`, and with a new account: every page, answering, undo, search, delete, both ways of dates, password, suspend. Also with the clock on 2 January 2027 and with an account that is suspended while it is in use.
2. The main actions worked and the numbers on Today, Calendar and Statistics agreed. Five weak places came out:
   - An old note said "3 Jan Answered". It was January 2026, but it looked like the coming one. A date more than half a year away now shows its year.
   - "Since 30 Dec 2026" on Account and Users took the day from UTC. For an account made before 7 in the morning in Thailand that is the day before. Now it is the day on the clock of the computer.
   - A wrong current password was reported at the end of the form. Now the message stands at that field, and the field gets the focus.
   - The list of users had no search. Now it has one, by a part of the email. The API does the search (`GET /admin/users?q=`).
   - Messages of the API had no full stop, our own had one. `problemText` adds it.

**Why**
- Half a year and not "another year": on 2 January, "27 Dec" is clear without a year. A date without a year always means the nearest one.
- `useForm` now accepts an error that names its field. So the page decides which field the server means, and the form shows it like any other wrong field.
- The API searches and not the browser, because the browser has only 20 users at a time.
- The full stop is added in one place in the front end. The texts of the API stay as they are, for other programs that use it.

**Checked**: 193 unit tests (4 new), 26 with a database (1 new), lint, 34 browser tests (two of them check more now). By eye at 1280 and 390 px. After the tests one CSS rule changed: the dates with a year broke into two lines on a phone. That was only looked at. Not checked: the live site with an account, a real phone.

**Went wrong**
- In the first run four browser tests on the phone size ran out of time and one database test failed, while the computer was very busy. Run again, all five passed. In the failed database test the first request never appeared in the log of the API. Why is not known; if it comes back, look there first.
- The error of the dates was there since the page was built. The demo has no note from last year, so nobody saw it.

**Explain it yourself**
1. Why does "3 Jan" mean another day on 30 December than on 2 January?
2. An account was made at 03:00 in Bangkok. Which day does `createdAt.slice(0, 10)` give, and why?
3. Why must the search for users escape `%` and `_`?
4. What happens when someone presses "Show more users" and types in the search before the answer comes?

## 2026-12-30: The five fixes are live, and CI turned red

**Did, in this order**
1. Thurein said yes. Pushed `redesign` and `main` (`0a1f79e`). Vercel built both projects. The 28 tests for a visitor passed on the live site, and the new share picture is there.
2. CI failed on both branches: two phone tests of the signed-in pages. The page said "Too many attempts, please try again later."
3. Repeated it on the local site and counted in the log of the API: 12 requests against a limit of 10 in 15 minutes (sign in, sign up, sign out, change password). The new check of a wrong password had added one per size. The app itself was right.
4. Now each size has its own run with a new API, so each counts 6. In CI the two sizes are two jobs side by side.

**Why** not a higher limit for tests: then the tests would use another app than the visitors. Two runs keep the real limit, and every check stays.

**Checked**: both sizes locally, 17 and 17 tests, and lint. CI itself only runs after the next push.

**Went wrong**
- `main` was pushed right after `redesign`, before CI was green. The rule is: first green on `redesign`, then `main`. This time the app was not broken, but nobody knew that yet.
- In the QA before, phone tests had failed in one run, and "the computer was busy" was the answer. The limit was probably part of it. Read the page of a failed test before blaming the computer.

**Explain it yourself**
1. Why did only the phone tests fail, when both sizes do the same steps?
2. Why does a new start of the API set the count back to zero, and what does that mean for the limit on a server with many instances?
