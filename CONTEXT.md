# Scheduling

Terms specific to how items get scheduled for review. General app concepts (auth, admin, users, items-as-notes) aren't part of this glossary.

## Language

**Fixed Mode**:
Scheduling on a ladder of intervals (2 → 7 → a configurable final interval). A remembered item goes one step forward, a Forgotten one goes back to the first step. This is the original 2-7-30 behavior, generalized so the final interval is a setting instead of a hardcoded 30.
_Avoid_: Standard, Extended (both were candidate names for what turned out to be the same mode with a different final-interval setting — see the final-interval note below)

**Adaptive Mode**:
Scheduling where the next interval is computed by FSRS from a Grade given at each review plus the item's own Difficulty/Stability, with no fixed ceiling — the item's own review history decides how far out it goes next. Uses FSRS's published default parameters, not personalized per user. Never auto-completes/archives — Stability can grow indefinitely, so "done" isn't a natural state the way it is for Fixed Mode; deleting the item is how you stop.
_Avoid_: Anki-like, Smart mode, SM-2 (an earlier, simpler algorithm considered and rejected in favor of FSRS — see the ADR)

**Final interval**:
The configurable longest gap (in days) a Fixed Mode item's ladder reaches before archiving. Default 30 — the original graded-spec value. Raising it is what "Extended" used to mean, before that turned out to be this one setting rather than a separate mode.

**Grade**:
The judgment given at a review: `Again` / `Hard` / `Good` / `Easy` (the Anki-standard 4-value scale). In Adaptive Mode it is required and feeds FSRS's recalculation of the item's Difficulty and Stability. Fixed Mode takes only `Good` and `Again`. Fixed reviews from before 2026-12-29 have no Grade: they say "answered", never "remembered".
_Avoid_: Difficulty rating (collides with FSRS's own "Difficulty," a different per-item value — see below)

**Difficulty** (FSRS):
FSRS's own tracked value for how intrinsically hard an item is to remember, updated after every Grade. Not the same thing as a Grade — a card's Difficulty is state that persists across reviews, a Grade is the one-off input for a single review.

**Stability** (FSRS):
FSRS's tracked estimate of how many days until recall probability decays to the target threshold. This is the number that actually determines an Adaptive item's next interval.

**Retrievability** (FSRS):
FSRS's estimate of the current probability of recalling an item right now, decaying from 100% since the last review as a function of Stability and elapsed time. Used internally by FSRS's own formulas; not something the UI necessarily needs to show.

**Remembered / Forgotten**:
The two answers the screens offer, in both modes: Remembered is Grade `Good`, Forgotten is Grade `Again`. A Forgotten Fixed item goes back to stage 0 and is due in 2 days, whatever its stage was. In the per-day counts, `Hard` and `Easy` also count as Remembered.
_Avoid_: Failed, Wrong

**Question**:
What a note answers, shown before the note itself so the user can try to recall it. Can be empty: notes from before it existed have none and are simply shown to read.

**Undo**:
Puts an item's schedule back as it was before its last review, Skip, Reset or Mode switch, and deletes the review row that action made. One step only. It never touches the text or the Question. Not the same as Restore, which brings a deleted item back.

**Mode switch**:
Changing an item's mode after creation. Always a full reset, never a converted carry-over — the two modes' progress isn't honestly comparable (a Fixed "stage" and Adaptive's Difficulty/Stability don't map onto each other). Adaptive → Fixed lands the item at Fixed's stage 0, as if newly added today (`nextReviewDate` = today + 2 days). Fixed → Adaptive lands it at Adaptive's own start-of-life state as of today. Safe to discard progress either way because Adaptive's next Grade self-corrects the interval within a review or two regardless of where it started.

**Reset**:
Wiping an item's progress back to its own mode's start-of-life state, as of today — the same underlying operation as Mode switch, just landing on the same mode instead of the other one. An escape hatch for "I don't trust/remember this at all anymore," available per item regardless of mode. Always goes all the way back to stage 0 (Fixed) or fresh Difficulty/Stability (Adaptive) — never a partial rewind.

**Skip**:
Marking a due item as not reviewed today without touching its schedule progress — `nextReviewDate` moves forward by 1 day, nothing else changes. Exists for both modes: it answers "I didn't engage with this today," which is a different question from Adaptive's `Again` grade ("I engaged and got it wrong").

**No early reviews**:
An item can't be reviewed or skipped before its own `nextReviewDate`. Applies identically to both modes, no exceptions — the review-history moon grid's "today" calculation is only honest because this holds for every item regardless of mode.
