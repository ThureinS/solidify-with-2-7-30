# Design system

The look of Solidify: question cards that come out of a box, on one green
ground. No CSS library. **See every part on one page: `/design-system`** in the
app, drawn by the real components.

## Where things are

| Place | What |
|---|---|
| `frontend/src/ui/` | shared parts that know nothing about notes |
| `frontend/src/components/` | parts of Solidify: review card, pockets, charts |
| `frontend/src/styles/tokens.css` | colours, text sizes, corners |
| `frontend/src/styles/parts.css` | the look of `src/ui` |
| `frontend/src/styles/index.css` | the order of all CSS files; a later file wins |

To add something: look in `src/ui` first. A page never writes its own
`<button>`, text `<input>` or white sheet. When two pages need the same new
thing, it becomes a part in `src/ui`, with an example on `/design-system`. Two
things exist only once and stay where they are: a day or month in the calendar,
and the slider of a chart.

## Colours

There is one theme. The names are CSS variables on `.solidify`.

| Name | Colour | For |
|---|---|---|
| `--background` | `#a9ddc8` | the ground of every page |
| white | `#fff` | cards and sheets: what you read or fill in |
| `--dark` | `#10231b` | text, frames, the main button |
| `--accent` | `#c41b25` | red: the count of waiting notes, errors, the thumb of a slider |
| `--pocket` | the accent | the box the cards go into |
| `--remembered` | `#0e5a41` | hover of Remembered and of every main button |
| `--ground` | green or white | what a part stands on; a sheet and a card set it to white |
| `--new` | `#ffd34d` | yellow: the card that just moved, and where it would go |
| `--tint` | `#cdebdf` | the quiet second button, hover on white |
| `--level-1` to `--level-4` | light to dark green | how much you did on a day |

Red text stands only on white. On the green ground its contrast is 3.9 to 1,
and small text needs 4.5 to 1.

## Text

Parkinsans, one font file for all weights, served from our own site.

| Name | Size | For |
|---|---|---|
| `--text-xs` | 13 px | labels in tight places |
| `--text-s` | 15 px | second line, hint |
| `--text-m` | 17 px | text and buttons |
| `--text-l` | 18 to 21 px | section title, message |
| `--text-xl` | 21 to 27 px | question on a card, month |
| `--text-2xl` | 24 to 38 px | page title |
| `--text-number` | 64 px | the one big number in the calendar |

Every `font-size` is one of these. They are in `rem`, so they follow the text
size of the browser. Breakpoints are in `em` for the same reason: a big text
size gets the layout of a small window.

## Parts

| Part | Class | Rule |
|---|---|---|
| Card | `.card` | one question at a time; the edges of the next cards show behind it |
| Pockets | `.pockets` | where a card goes: 2 days, 7 days, 30 days, finished |
| Sheet | `<Sheet>` | a white area for everything that is not a card |
| Main button | `<Button kind="main">` | dark; one per group |
| Button | `<Button>` | a frame, no fill; `to` makes it a link |
| Quiet button | `<Button kind="quiet">` | the second choice next to a main button |
| Text field | `<Field>` | the label is inside while empty, on the frame with the focus or a text |
| Form | `useForm` | checks the fields, goes to the first wrong one, sends once; an error of the server can name its field too |
| Problem | `<Problem>` | what is wrong with the whole form; one field says it with `error` |
| Choice bar | `<ChoiceBar>` | a few choices, exactly one is picked |
| Checkbox | `<Checkbox>` | on or off |
| Icon | `<Icon>` | always beside a word; the drawings are in `icons.js` |
| Page | `<ReadingPage>` | title of the tab, heading, first line |
| Message | `<Toast>` | what just happened, with Undo; never a pop-up; `number` is new for every message |
| Question first | `<ConfirmDialog>` | only when Undo cannot take it back, such as suspending an account |
| Chart | `.chart` | the result as a sentence, the drawing, a slider to pick a point |

## Rules

- **Undo instead of "Are you sure?"** The action happens at once and can be
  taken back.
- **No pressure.** No streaks, goals or percentages of what was missed.
- **Only true numbers.** A number on a page comes from saved answers
  ([ADR 0003](./adr/0003-showcase-features-must-not-misrepresent-data.md)).
- **Short texts.** A button says what it does: Remembered, Forgot, Skip until
  tomorrow.
- **A line under a word** marks a link inside a sentence, nothing else.

## Text fields

- The label is a real `<label>` and is always there. A placeholder alone would
  disappear with the first letter.
- An example is a placeholder too, but it shows only after the label has moved
  up. So never put something important in it; use `hint`.
- A label is short: it has to fit on one line of a small phone.

## Accessibility

- Every control works with the keyboard and shows a dark ring with the focus.
  When a control disappears, the focus goes to the next useful one.
- A target is at least 44 px high.
- The name a screen reader says contains the text on the control. Extra words
  stand in `.visually-hidden`.
- Colour never says something alone: a word, a number or a place says it too.
- With "reduce motion" nothing moves.
- Text at 200 % works on a phone (the last block of `small-windows.css`), and so
  does the high contrast of Windows (`forced-colors.css`).
- A double click never does two things: a new card and a form that was just sent
  take no press for a moment.
- `npm run test:e2e` checks every page with axe in two sizes. Before a release
  someone also tries the pages with a screen reader and on a real phone.
