# A forgotten 2-7-30 note starts again at 2 days

Until December 2026 a review in Fixed Mode had no answer to "did you remember it?". Pressing Review moved the note one step forward either way, so a note could be finished without ever being remembered.

Now the screens ask, so "Forgot" needs a rule. Three are possible:

- **Stay on the same step.** Against it: a note forgotten after 7 days would wait 7 days again, longer than the memory just lasted.
- **One step back.** Against it: harder to explain, and after a forgotten 30-day review it still means 7 days.
- **Start again at 2 days.** The rule fits in one sentence. It is also how a Leitner box works: a forgotten card goes back to the first compartment.

Decided: **a Fixed review takes the grade `GOOD` (next step) or `AGAIN` (back to stage 0, due in 2 days).** The app also asks a forgotten note once more on the same day. That second try is practice: it is not saved and does not move the date.

Reviews from before have no grade. They say "answered" and never count as remembered, because nobody asked (see [ADR 0003](./0003-showcase-features-must-not-misrepresent-data.md)). The API still accepts a Fixed review without a grade and moves it forward, so the old front end keeps working while a new version goes live.
