import { addDays } from '../dates';
import { firstMemory, intervalDays, nextMemory } from './fsrs';
import { FIRST_GAP, SECOND_GAP } from './schedule';

// Sample notes for the demo. Their dates are counted from today, so the demo
// never looks old. The past reviews follow the same rules as real ones.
const LAST_GAP = 30;
const GAPS = [FIRST_GAP, SECOND_GAP, LAST_GAP];

// [question, note, reviews done, days until the next one (negative = late)]
const FIXED_NOTES = [
  [
    'What does a database index make faster, and what does it make slower?',
    'A database index speeds up reads but slows down every write.',
    0,
    0,
  ],
  [
    'How do git rebase and git merge treat your commit history?',
    'git rebase rewrites commits. git merge keeps both histories.',
    1,
    -1,
  ],
  [
    'What do Docker containers share with the machine they run on?',
    'Docker containers share the kernel of the host machine.',
    2,
    0,
  ],
  ['Where does Redis keep its data?', 'Redis is a key-value store that keeps its data in memory.', 0, 0],
  // A note from before questions existed. It is shown to read.
  [null, 'HTTP 409 means the request conflicts with the current state.', 0, 0],
  [
    'What happens to the other writes when one write in a transaction fails?',
    'A transaction saves all of its writes or none of them.',
    1,
    4,
  ],
  [
    'What is the difference between hashing and encryption?',
    'Hashing is one way. Encryption can be reversed.',
    1,
    5,
  ],
  ['When does a control need an ARIA label?', 'ARIA labels name a control that has no visible text.', 2, 17],
  ['What does a 304 answer tell the browser?', '304 means the copy in the browser cache is still good.', 0, 1],
  ['What does git stash do with your changes?', 'git stash puts unfinished changes aside and cleans the folder.', 0, 2],
  ['Why is a password hash salted?', 'A salt makes equal passwords get different hashes.', 0, 2],
  ['What does the event loop run first, promises or timers?', 'Waiting promise callbacks run before the next timer.', 0, 2],
  ['What is the difference between null and undefined?', 'undefined means no value was set. null is set on purpose.', 1, 1],
  ['What does a foreign key prevent?', 'A foreign key stops rows that point to nothing.', 1, 3],
  ['When does useEffect run its cleanup?', 'Cleanup runs before the next effect and when the component leaves.', 1, 4],
  ['What does HTTPS hide from the network?', 'HTTPS hides the content and the path, but not the host name.', 1, 5],
  ['Which index column comes first in a two-column index?', 'Put the column you always filter by first.', 1, 5],
  ['What makes a request idempotent?', 'Sending it twice leaves the same result as sending it once.', 1, 6],
  ['How does a left join treat rows without a match?', 'A left join keeps them and fills the other side with null.', 1, 7],
  ['What does the unknown type in TypeScript force you to do?', 'You must check an unknown value before you use it.', 1, 7],
  ['What is a race condition?', 'The result depends on which of two actions finishes first.', 2, 9],
  ['What does rem measure?', '1 rem is the font size of the root element.', 2, 10],
  ['Why should a list endpoint use pages?', 'Pages keep the answer small when the table grows.', 2, 12],
  ['What does a 401 mean, and what does a 403 mean?', '401: we do not know who you are. 403: you are not allowed.', 2, 12],
  ['What is the N+1 query problem?', 'One query for the list, then one more for every row in it.', 2, 12],
  ['What does docker compose add to Docker?', 'It starts several containers together from one file.', 2, 16],
  ['What does an HttpOnly cookie protect against?', 'JavaScript on the page cannot read an HttpOnly cookie.', 2, 17],
  ['When is a memoised value computed again?', 'It is computed again when one of its inputs changes.', 2, 20],
  ['What does a unit test leave out?', 'A unit test leaves out the network and the database.', 2, 23],
  ['What does the CSS property inset set?', 'inset sets top, right, bottom and left at once.', 2, 23],
  ['Why do we keep migrations in git?', 'Then every database can reach the same shape in the same order.', 2, 26],
  ['What does a reverse proxy do?', 'It takes requests from outside and passes them to the right server.', 2, 29],
];

// [question, note, reviews done, days until the next one]
const ADAPTIVE_NOTES = [
  [
    'When would you use CSS Grid, and when Flexbox?',
    'CSS Grid places items in two dimensions. Flexbox works in one.',
    2,
    0,
  ],
  ['Why does React ask for a key on list items?', 'React keys tell siblings apart between two renders.', 3, 6],
];

// [question, note, days since the last review]
const FINISHED_NOTES = [
  [
    'What can a closure still use after its function has returned?',
    'A closure keeps the variables of the scope that made it.',
    9,
  ],
  [
    'Who enforces CORS, the browser or the server?',
    'CORS is enforced by the browser, not by the server.',
    15,
  ],
  ['What does DNS translate?', 'DNS turns a name into an IP address.', 21],
  ['What is the default port of PostgreSQL?', 'PostgreSQL listens on port 5432.', 34],
  ['What does a linter find?', 'A linter finds likely mistakes without running the code.', 52],
];

const remembered = (date) => ({ date, result: 'REVIEWED', grade: 'GOOD' });

// lastDay is the day of the last review, or the day the note was written.
function fixedNote(question, text, reviewsDone, lastDay) {
  const reviews = [];
  let day = lastDay;
  for (let i = reviewsDone - 1; i >= 0; i -= 1) {
    reviews.unshift(remembered(day));
    day = addDays(day, -GAPS[i]);
  }
  return {
    question,
    text,
    mode: 'FIXED',
    stage: Math.min(reviewsDone, 2),
    isComplete: reviewsDone === 3,
    finalIntervalDays: LAST_GAP,
    dateAdded: day,
    nextReviewDate: reviewsDone === 3 ? lastDay : addDays(lastDay, GAPS[reviewsDone]),
    reviews,
  };
}

// The gaps of an adaptive note come from FSRS, so first count them forward,
// then place the whole history so that the next review falls on dueDate.
function adaptiveNote(question, text, reviewsDone, dueDate) {
  const offsets = [];
  let memory = null;
  let offset = 0;
  let gap = 0;
  for (let i = 0; i < reviewsDone; i += 1) {
    memory = memory ? nextMemory(memory, 'GOOD', gap) : firstMemory('GOOD');
    offsets.push(offset);
    gap = intervalDays(memory.stability);
    offset += gap;
  }
  const dateAdded = addDays(dueDate, -offset);
  const reviews = offsets.map((days) => remembered(addDays(dateAdded, days)));
  return {
    question,
    text,
    mode: 'ADAPTIVE',
    ...memory,
    dateAdded,
    lastReviewDate: reviews.at(-1).date,
    nextReviewDate: dueDate,
    reviews,
  };
}

export function sampleNotes(today) {
  const fixed = FIXED_NOTES.map(([question, text, done, days]) =>
    fixedNote(question, text, done, addDays(today, days - GAPS[done])),
  );
  const adaptive = ADAPTIVE_NOTES.map(([question, text, done, days]) =>
    adaptiveNote(question, text, done, addDays(today, days)),
  );
  const finished = FINISHED_NOTES.map(([question, text, days]) => fixedNote(question, text, 3, addDays(today, -days)));
  return [...fixed, ...adaptive, ...finished].map((note, index) => ({ id: `sample-${index + 1}`, ...note }));
}
