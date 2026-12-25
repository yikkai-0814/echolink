/**
 * Mastery Bridge tests, through the real API:
 *   sync a finished session -> suggestion in the teacher's queue
 *   -> teacher approves -> card on the child's board.
 *
 * The first part replays Proposal Section 5, Steps 3–5 with Adam's seeded
 * history (Apple correct on the first try in his two earlier sessions).
 */
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db';
import { app, bearer, childToken, staffToken, teacherToken } from './helpers';

let adam: { token: string; id: string };
let siti: { token: string; id: string };
let teacher: string;
let otherTeacher: string;
let unit: Record<string, string>;
let card: Record<string, string>;

const sync = (token: string, records: unknown[]) => request(app).post('/api/sync').set(bearer(token)).send({ records });

type Answer = [target: string, firstSelected: string, wrongTaps: number];
type Rec = { id: string; type: string; payload: Record<string, unknown> };

/** A whole session as sync records: the session, then one record per answer. */
function sessionBatch(unitKey: string, answers: Answer[], opts: { finished: boolean; startedAt?: Date; level?: number }): Rec[] {
  const id = randomUUID();
  const startedAt = (opts.startedAt ?? new Date()).toISOString();
  return [
    {
      id,
      type: 'session',
      payload: {
        unitId: unit[unitKey],
        activityId: 'picture-matching',
        startedAt,
        endedAt: opts.finished ? new Date().toISOString() : null,
        questionCount: answers.length,
        ...(opts.level && { area: 'learn', level: opts.level }),
      },
    },
    ...answers.map(([target, firstSelected, wrongTaps]) => ({
      id: randomUUID(),
      type: 'attempt',
      payload: {
        sessionId: id,
        targetCardId: card[target],
        firstSelectedCardId: card[firstSelected],
        wrongTaps,
        responseMs: 2000,
        createdAt: startedAt,
      },
    })),
  ];
}

const pendingFor = (studentId: string) =>
  prisma.masterySuggestion.findMany({ where: { studentId, status: 'PENDING' }, include: { card: true } });

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

beforeAll(async () => {
  adam = await childToken('Adam');
  siti = await childToken('Siti');
  teacher = await teacherToken();
  await prisma.user.upsert({
    where: { email: 'mastery.other@echolink.test' },
    update: { active: true },
    create: { role: 'TEACHER', name: 'Cikgu Lain', email: 'mastery.other@echolink.test', passwordHash: await bcrypt.hash('other123', 4) },
  });
  otherTeacher = await staffToken('mastery.other@echolink.test', 'other123');
  unit = Object.fromEntries((await prisma.unit.findMany()).map((u) => [u.key, u.id]));
  card = Object.fromEntries((await prisma.card.findMany()).map((c) => [c.key, c.id]));
});

describe('Section 5 demo: Apple is suggested after Adam’s session, approved, and appears on his board', () => {
  // Step 3: banana needed a hint; grape, apple, orange, papaya correct first time (4 of 5).
  const demo: Answer[] = [
    ['banana', 'orange', 1],
    ['grape', 'grape', 0],
    ['apple', 'apple', 0],
    ['orange', 'orange', 0],
    ['papaya', 'papaya', 0],
  ];
  let batch: Rec[];
  let suggestionId: string;

  it('makes no suggestion while the session is still running', async () => {
    batch = sessionBatch('fruit', demo, { finished: false });
    const res = await sync(adam.token, batch);
    expect(res.body.rejected).toEqual([]);
    expect(await pendingFor(adam.id)).toHaveLength(0);
  });

  it('suggests exactly one card, Apple (3 of the last 3 sessions), when the session ends', async () => {
    const end = { ...batch[0], payload: { ...batch[0].payload, endedAt: new Date().toISOString() } };
    await sync(adam.token, [end]);

    const pending = await pendingFor(adam.id);
    expect(pending.map((s) => s.card.key)).toEqual(['apple']);
    expect(JSON.parse(pending[0].evidence)).toMatchObject({ answers: 3, firstTryCorrect: 3, accuracy: 1, threshold: 0.8 });
    suggestionId = pending[0].id;
  });

  it('does not suggest it twice when the tablet re-sends the same records', async () => {
    batch[0].payload.endedAt = new Date().toISOString();
    await sync(adam.token, batch);
    expect(await pendingFor(adam.id)).toHaveLength(1);
  });

  it("shows in Adam's teacher's approval queue, with the evidence", async () => {
    const res = await request(app).get('/api/mastery/suggestions').set(bearer(teacher));
    expect(res.status).toBe(200);
    const apple = res.body.find((s: { id: string }) => s.id === suggestionId);
    expect(apple).toMatchObject({
      student: { id: adam.id, name: 'Adam' },
      card: { key: 'apple', label: 'apple' },
      folderName: 'Food & Drinks',
      evidence: { answers: 3, firstTryCorrect: 3 },
    });
  });

  it("is invisible to another teacher, who also can't approve it (404)", async () => {
    const list = await request(app).get('/api/mastery/suggestions').set(bearer(otherTeacher));
    expect(list.body).toEqual([]);
    const approve = await request(app).post(`/api/mastery/suggestions/${suggestionId}/approve`).set(bearer(otherTeacher));
    expect(approve.status).toBe(404);
  });

  it('is not on the board before approval', async () => {
    const bundle = await request(app).get('/api/me/bundle').set(bearer(adam.token));
    expect(bundle.body.boardCards.map((c: { key: string }) => c.key)).not.toContain('apple');
  });

  it('one-click approval puts Apple on Adam’s board, after the cards already there', async () => {
    const res = await request(app).post(`/api/mastery/suggestions/${suggestionId}/approve`).set(bearer(teacher));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('APPROVED');

    const bundle = await request(app).get('/api/me/bundle').set(bearer(adam.token));
    const board = bundle.body.boardCards.map((c: { key: string }) => c.key);
    expect(board).toEqual(['water', 'milk', 'apple']); // existing cards keep their positions
    const unlocked = await prisma.unlockedCard.findUniqueOrThrow({
      where: { studentId_cardId: { studentId: adam.id, cardId: card.apple } },
    });
    expect(unlocked.source).toBe('mastery');
  });

  it('cannot be decided twice (409)', async () => {
    const res = await request(app).post(`/api/mastery/suggestions/${suggestionId}/reject`).set(bearer(teacher));
    expect(res.status).toBe(409);
  });

  it('is not suggested again once the card is on the board', async () => {
    await sync(adam.token, sessionBatch('fruit', [['apple', 'apple', 0]], { finished: true }));
    expect(await pendingFor(adam.id)).toHaveLength(0);
  });
});

describe('"Not yet" (reject)', () => {
  // Siti practises tea in three finished sessions, correct every time.
  const teaSession = (startedAt: Date) => sessionBatch('drinks', [['tea', 'tea', 0]], { finished: true, startedAt });
  let first: unknown[];

  it('keeps the card off the board and does not re-suggest it without new practice', async () => {
    first = teaSession(daysAgo(3));
    await sync(siti.token, first);
    await sync(siti.token, teaSession(daysAgo(2)));
    await sync(siti.token, teaSession(daysAgo(1)));
    const [tea] = await pendingFor(siti.id);
    expect(tea.card.key).toBe('tea');

    const res = await request(app).post(`/api/mastery/suggestions/${tea.id}/reject`).set(bearer(teacher));
    expect(res.body.status).toBe('REJECTED');

    await sync(siti.token, first); // an old session re-sent: no new evidence
    expect(await pendingFor(siti.id)).toHaveLength(0);
    const bundle = await request(app).get('/api/me/bundle').set(bearer(siti.token));
    expect(bundle.body.boardCards.map((c: { key: string }) => c.key)).not.toContain('tea');
  });

  it('suggests it again after a new session that still meets the rule', async () => {
    await sync(siti.token, teaSession(new Date(Date.now() + 1000)));
    expect((await pendingFor(siti.id)).map((s) => s.card.key)).toEqual(['tea']);
  });
});

describe('Learn level 1 answers and word mastery', () => {
  const play = (level: number, day: number, answers: Answer[]) =>
    sync(siti.token, sessionBatch('drinks', answers, { finished: true, startedAt: daysAgo(day), level }));
  const suggested = async () => (await pendingFor(siti.id)).map((s) => s.card.key);

  it('are saved, scored and reported, but never suggest a word', async () => {
    // Five perfect sessions, each also asking for a picture from a unit Siti does not have.
    const answers: Answer[] = [['hot-chocolate', 'hot-chocolate', 0], ['mango', 'mango', 0]];
    for (const day of [9, 8, 7, 6, 5]) expect((await play(1, day, answers)).body.rejected).toEqual([]);
    expect(await suggested()).not.toContain('hot-chocolate');
    expect(await suggested()).not.toContain('mango');

    // The other-unit answer counts for the session (the level 1 score).
    const sessions = await prisma.learningSession.findMany({ where: { studentId: siti.id, level: 1, attempts: { some: { targetCardId: card.mango } } } });
    expect(sessions.map((s) => s.firstTryCorrect)).toEqual([2, 2, 2, 2, 2]);

    const report = await request(app).get(`/api/students/${siti.id}/progress`).set(bearer(teacher));
    const word = (label: string) => report.body.words.find((w: { label: string }) => w.label === label);
    expect(word('hot chocolate')).toMatchObject({ answers: 5, firstTryCorrect: 5, pendingSuggestion: false });
    expect(word('mango')).toMatchObject({ answers: 5, firstTryCorrect: 5, unitName: 'Fruit', pendingSuggestion: false });
  });

  it('do not fill the gap: two level 2 sessions are still not enough, the third is', async () => {
    await play(2, 4, [['hot-chocolate', 'hot-chocolate', 0]]);
    await play(2, 3, [['hot-chocolate', 'hot-chocolate', 0]]);
    expect(await suggested()).not.toContain('hot-chocolate');
    await play(2, 2, [['hot-chocolate', 'hot-chocolate', 0]]);
    const s = (await pendingFor(siti.id)).find((x) => x.card.key === 'hot-chocolate')!;
    expect(JSON.parse(s.evidence)).toMatchObject({ answers: 3, firstTryCorrect: 3 }); // level 2 answers only
  });

  it('do not spoil it either: level 1 mistakes are left out', async () => {
    for (const day of [9, 8, 7]) await play(2, day, [['lime-juice', 'lime-juice', 0]]);
    await prisma.masterySuggestion.deleteMany({ where: { studentId: siti.id, cardId: card['lime-juice'] } });
    await play(1, 1, [['lime-juice', 'apple', 1]]);
    expect(await suggested()).toContain('lime-juice');
  });

  it('a teacher can still add the word to Talk directly', async () => {
    const res = await request(app).post(`/api/students/${siti.id}/board-cards`).set(bearer(teacher)).send({ cardId: card.mango });
    expect(res.status).toBeLessThan(300);
    const bundle = await request(app).get('/api/me/bundle').set(bearer(siti.token));
    expect(bundle.body.boardCards.map((c: { key: string }) => c.key)).toContain('mango');
  });
});

describe('AAC sentences via POST /api/sync', () => {
  const sentence = (cardKeys: string[], text: string) => ({
    id: randomUUID(),
    type: 'aac',
    payload: { cardIds: cardKeys.map((k) => card[k] ?? k), sentenceText: text, language: 'en', createdAt: new Date().toISOString() },
  });

  it('stores a sentence for the child in the token, once even if re-sent', async () => {
    const record = sentence(['core-i-want', 'water'], 'I want water');
    await sync(adam.token, [record]);
    const res = await sync(adam.token, [record]);
    expect(res.body.accepted).toEqual([record.id]);

    const stored = await prisma.aacEvent.findMany({ where: { id: record.id } });
    expect(stored).toHaveLength(1);
    expect(stored[0].studentId).toBe(adam.id);
    expect(JSON.parse(stored[0].cardIds)).toEqual([card['core-i-want'], card.water]);
  });

  it('rejects a sentence with an unknown card', async () => {
    const res = await sync(adam.token, [sentence(['core-i-want', 'not-a-card'], 'I want ?')]);
    expect(res.body.rejected[0].reason).toMatch(/unknown card/);
  });

  it("does not let one child overwrite another child's sentence", async () => {
    const record = sentence(['core-help'], 'Help');
    await sync(adam.token, [record]);
    const res = await sync(siti.token, [record]);
    expect(res.body.rejected[0].reason).toMatch(/another student/);
  });
});
