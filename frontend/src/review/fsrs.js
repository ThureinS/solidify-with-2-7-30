// The browser's own copy of the FSRS-6 formulas (see schedule.js for the reason). Only the two grades of the review card are here: GOOD ("I
// remembered it") and AGAIN ("I forgot it"). The source is
// src/services/fsrs.service.js; tests/demoSchedule.test.js compares the two.
const W = [
  0.212, 1.2931, 2.3065, 8.2956, 6.4133, 0.8334, 3.0194, 0.001, 1.8722, 0.1666, 0.796, 1.4835, 0.0614, 0.2629,
  1.6483, 0.6014, 1.8729, 0.5425, 0.0912, 0.0658, 0.1542,
];
const GRADE_VALUES = { AGAIN: 1, GOOD: 3 };
const EASY_VALUE = 4;
const DECAY = -W[20];
const FACTOR = 0.9 ** (1 / DECAY) - 1;

const clampDifficulty = (difficulty) => Math.min(Math.max(difficulty, 1), 10);
const rawDifficulty = (gradeValue) => W[4] - Math.exp(W[5] * (gradeValue - 1)) + 1;

export function firstMemory(grade) {
  const value = GRADE_VALUES[grade];
  return { stability: W[value - 1], difficulty: clampDifficulty(rawDifficulty(value)) };
}

// The chance, from 0 to 1, that a note is still remembered some days after its
// last answer.
export function recallAfter(stability, days) {
  return (1 + (FACTOR * days) / stability) ** DECAY;
}

export function nextMemory({ stability, difficulty }, grade, elapsedDays) {
  const recall = recallAfter(stability, elapsedDays);
  const nextStability =
    grade === 'AGAIN'
      ? W[11] * difficulty ** -W[12] * ((stability + 1) ** W[13] - 1) * Math.exp((1 - recall) * W[14])
      : stability *
        (1 + Math.exp(W[8]) * (11 - difficulty) * stability ** -W[9] * (Math.exp((1 - recall) * W[10]) - 1));

  const change = ((10 - difficulty) * -(W[6] * (GRADE_VALUES[grade] - 3))) / 9;
  const nextDifficulty = W[7] * rawDifficulty(EASY_VALUE) + (1 - W[7]) * (difficulty + change);

  return { stability: Math.max(nextStability, 0.001), difficulty: clampDifficulty(nextDifficulty) };
}

export function intervalDays(stability) {
  return Math.max(Math.round(stability), 1);
}
