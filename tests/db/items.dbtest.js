import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../src/app.js';
import prisma from '../../src/lib/prisma.js';
import jwt from '../../src/lib/jwt.js';

const TODAY = '2026-12-29';
let user;

// The app allows 100 calls a minute per address. Every user here gets an
// address of their own, so the tests do not run into that limit.
app.set('trust proxy', 1);
let userCount = 0;

// Every test has its own user, so no test sees the notes of another one.
async function createUser() {
  const created = await prisma.user.create({ data: { email: `${randomUUID()}@example.com`, passwordHash: 'x' } });
  userCount += 1;
  return { token: jwt.signToken({ userId: created.id, tokenVersion: 0 }), address: `10.0.0.${userCount}` };
}

function call(method, path, body, { token, address } = user) {
  return request(app)
    [method](`/api/v1/items${path}`)
    .set({ Authorization: `Bearer ${token}`, 'X-Forwarded-For': address })
    .send(body);
}

async function addNote(fields = {}) {
  const { body } = await call('post', '', { text: 'An index slows down writes.', date: '2026-12-27', ...fields });
  return body;
}

// A row as it is in the database, to compare before and after an undo.
const rowOf = (id) => prisma.item.findUnique({ where: { id }, include: { reviews: true } });

beforeEach(async () => {
  user = await createUser();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('the question of a note', () => {
  it('is saved, shown and changed', async () => {
    const note = await addNote({ question: '  What does an index slow down? ' });
    expect(note.question).toBe('What does an index slow down?');

    const { body } = await call('patch', `/${note.id}`, { question: 'Why not index everything?' });
    expect(body).toMatchObject({ question: 'Why not index everything?', text: note.text });
    expect((await call('get', '')).body.items[0].question).toBe('Why not index everything?');
  });

  it('is not needed: the old calls still work and keep a saved question', async () => {
    expect((await addNote()).question).toBeNull();
    const note = await addNote({ question: 'Why?' });
    const { body } = await call('patch', `/${note.id}`, { text: 'New text' });
    expect(body).toMatchObject({ text: 'New text', question: 'Why?' });
  });

  it('can be removed, but an empty change or a long question is an error', async () => {
    const note = await addNote({ question: 'Why?' });
    expect((await call('patch', `/${note.id}`, { question: '' })).body.question).toBeNull();
    expect((await call('patch', `/${note.id}`, {})).status).toBe(400);
    expect((await call('patch', `/${note.id}`, { question: 'x'.repeat(201) })).status).toBe(400);
  });
});

describe('"I forgot it" on a 2-7-30 note', () => {
  it('goes back to 2 days and saves the grade', async () => {
    const note = await addNote();
    await call('post', `/${note.id}/review`, { date: TODAY, grade: 'GOOD' });
    const { body } = await call('post', `/${note.id}/review`, { date: '2027-01-05', grade: 'AGAIN' });
    expect(body).toMatchObject({ stage: 0, nextReviewDate: '2027-01-07', isComplete: false });
    expect(body.reviews.map((review) => review.grade)).toEqual(['GOOD', 'AGAIN']);
  });

  it('a review without a grade still works and stays without one', async () => {
    const note = await addNote();
    const { status, body } = await call('post', `/${note.id}/review`, { date: TODAY });
    expect(status).toBe(200);
    expect(body).toMatchObject({ stage: 1, reviews: [{ grade: null }] });
  });

  it('the history counts remembered and forgotten', async () => {
    const answers = [{ grade: 'GOOD' }, { grade: 'GOOD' }, { grade: 'AGAIN' }, {}];
    for (const answer of answers) {
      const note = await addNote();
      await call('post', `/${note.id}/review`, { date: TODAY, ...answer });
    }
    const { body } = await call('get', '/review-history?year=2026');
    expect(body.days).toEqual([
      { date: TODAY, reviewCount: 4, rememberedCount: 2, forgotCount: 1, skipCount: 0, state: 'full' },
    ]);
  });
});

describe('undo', () => {
  const actions = [
    ['an answer', 'FIXED', 'review', { date: TODAY, grade: 'GOOD' }],
    ['a forgotten answer', 'FIXED', 'review', { date: TODAY, grade: 'AGAIN' }],
    ['an adaptive answer', 'ADAPTIVE', 'review', { date: TODAY, grade: 'GOOD' }],
    ['a skip', 'FIXED', 'skip', { date: TODAY }],
    ['start over', 'FIXED', 'reset', { date: TODAY }],
    ['a change of mode', 'ADAPTIVE', 'mode', { date: TODAY, mode: 'FIXED' }],
  ];

  it.each(actions)('puts everything back after %s', async (_, mode, path, body) => {
    const note = await addNote({ mode, date: '2026-12-20' });
    // One earlier answer, so there is a row and a schedule that must survive.
    await call('post', `/${note.id}/review`, { date: '2026-12-22', grade: 'GOOD' });
    const before = await rowOf(note.id);

    expect((await call('post', `/${note.id}/${path}`, body)).status).toBe(200);
    expect((await call('post', `/${note.id}/undo`)).status).toBe(200);
    expect(await rowOf(note.id)).toEqual({ ...before, undoState: null });
  });

  it('opens a finished note again', async () => {
    const note = await addNote({ date: '2026-11-01' });
    for (const date of ['2026-11-03', '2026-11-10', '2026-12-10']) {
      await call('post', `/${note.id}/review`, { date, grade: 'GOOD' });
    }
    expect((await rowOf(note.id)).isComplete).toBe(true);
    const { body } = await call('post', `/${note.id}/undo`);
    expect(body).toMatchObject({ isComplete: false, stage: 2, nextReviewDate: '2026-12-10' });
    expect(body.reviews).toHaveLength(2);
  });

  it('works for one step only', async () => {
    const note = await addNote();
    expect((await call('post', `/${note.id}/undo`)).body.error.code).toBe('NOTHING_TO_UNDO');
    await call('post', `/${note.id}/skip`, { date: TODAY });
    expect((await call('post', `/${note.id}/undo`)).status).toBe(200);
    expect((await call('post', `/${note.id}/undo`)).status).toBe(409);
  });

  it('keeps a text that was changed after the answer', async () => {
    const note = await addNote();
    await call('post', `/${note.id}/skip`, { date: TODAY });
    await call('patch', `/${note.id}`, { text: 'Better text' });
    expect((await call('post', `/${note.id}/undo`)).body).toMatchObject({ text: 'Better text', reviews: [] });
  });
});

describe('restore', () => {
  it('brings a deleted note back with its reviews', async () => {
    const note = await addNote();
    await call('post', `/${note.id}/skip`, { date: TODAY });
    await call('delete', `/${note.id}`);
    expect((await call('get', `/${note.id}`)).status).toBe(404);

    const { status, body } = await call('post', `/${note.id}/restore`);
    expect(status).toBe(200);
    expect(body).toMatchObject({ deletedAt: null, reviews: [{ result: 'SKIPPED' }] });
    expect((await call('post', `/${note.id}/restore`)).status).toBe(200);
  });
});

describe('coming days', () => {
  it('counts the notes after today, without finished and deleted ones', async () => {
    await addNote(); // due today
    await addNote({ date: TODAY });
    await addNote({ date: TODAY });
    await addNote({ date: '2027-01-01' });
    const deleted = await addNote({ date: TODAY });
    await call('delete', `/${deleted.id}`);
    const finished = await addNote({ date: TODAY });
    await prisma.item.update({ where: { id: finished.id }, data: { isComplete: true } });

    const { body } = await call('get', `/upcoming?date=${TODAY}`);
    expect(body).toEqual({
      days: [
        { date: '2026-12-31', count: 2 },
        { date: '2027-01-03', count: 1 },
      ],
    });
    expect((await call('get', '/upcoming')).status).toBe(400);
  });

  it('lists the notes of one day', async () => {
    const wanted = await addNote({ date: TODAY });
    await addNote();
    const { body } = await call('get', '?due=2026-12-31');
    expect(body.items.map((item) => item.id)).toEqual([wanted.id]);
    expect(body.total).toBe(1);
  });
});

describe('search', () => {
  const search = async (q) => (await call('get', `?q=${encodeURIComponent(q)}`)).body.items.map((item) => item.preview);

  it('finds a word in the text or the question, in any case', async () => {
    await addNote({ text: 'Docker shares the kernel' });
    await addNote({ text: 'It shares the host', question: 'What does DOCKER share?' });
    await addNote({ text: 'Something else' });
    expect((await search('docker')).sort()).toEqual(['Docker shares the kernel', 'It shares the host']);
    expect(await search('  ')).toHaveLength(3);
  });

  it('reads % and _ and \\ as normal letters', async () => {
    await addNote({ text: '90% of it' });
    await addNote({ text: 'snake_case' });
    await addNote({ text: 'C:\\temp' });
    expect(await search('%')).toEqual(['90% of it']);
    expect(await search('_')).toEqual(['snake_case']);
    expect(await search('\\')).toEqual(['C:\\temp']);
  });
});

describe('the due notes', () => {
  it('come with their reviews, so the card can say when the last answer was', async () => {
    const note = await addNote({ date: '2026-12-20' });
    await call('post', `/${note.id}/review`, { date: '2026-12-22', grade: 'GOOD' });
    const { body } = await call('get', `/due?date=${TODAY}`);
    expect(body[0].reviews).toMatchObject([{ date: '2026-12-22', grade: 'GOOD' }]);
  });
});

describe('the notes of another person', () => {
  it('cannot be found, undone or restored', async () => {
    const note = await addNote({ text: 'My secret' });
    await call('post', `/${note.id}/skip`, { date: TODAY });
    const stranger = await createUser();
    expect((await call('get', '?q=secret', undefined, stranger)).body.items).toEqual([]);
    expect((await call('get', '/upcoming?date=2026-12-01', undefined, stranger)).body.days).toEqual([]);
    expect((await call('post', `/${note.id}/undo`, undefined, stranger)).status).toBe(404);
    await call('delete', `/${note.id}`);
    expect((await call('post', `/${note.id}/restore`, undefined, stranger)).status).toBe(404);
  });
});

describe('request log', () => {
  it('shows the path, but not what a person searched for', async () => {
    const write = vi.spyOn(process.stdout, 'write').mockReturnValue(true);
    let log;
    try {
      await call('get', '?q=my-private-words');
      log = write.mock.calls.map(([line]) => String(line)).join('');
    } finally {
      write.mockRestore();
    }
    expect(log).toContain('/api/v1/items');
    expect(log).not.toContain('my-private-words');
  });
});
