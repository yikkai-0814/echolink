/**
 * Sync endpoint tests (Fault Tolerance + Security).
 * Uses Siti (Drinks unit) so Adam's Section 5 demo data stays untouched.
 */
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { prisma } from '../src/db';
import { app, bearer, childToken } from './helpers';

let siti: { token: string; id: string };
let adam: { token: string; id: string };
let drinksUnitId: string;
let card: Record<string, string>;

const sync = (token: string, records: unknown[]) => request(app).post('/api/sync').set(bearer(token)).send({ records });

const sessionRecord = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  type: 'session',
  payload: { unitId: drinksUnitId, activityId: 'picture-matching', startedAt: new Date().toISOString(), questionCount: 2, ...extra },
});

const attemptRecord = (id: string, sessionId: string, target: string, firstSelected: string, wrongTaps: number) => ({
  id,
  type: 'attempt',
  payload: {
    sessionId,
    targetCardId: card[target],
    firstSelectedCardId: card[firstSelected],
    wrongTaps,
    responseMs: 1500,
    createdAt: new Date().toISOString(),
  },
});

beforeAll(async () => {
  siti = await childToken('Siti');
  adam = await childToken('Adam');
  drinksUnitId = (await prisma.unit.findUniqueOrThrow({ where: { key: 'drinks' } })).id;
  const cards = await prisma.card.findMany({ select: { id: true, key: true } });
  card = Object.fromEntries(cards.map((c) => [c.key, c.id]));
});

describe('POST /api/sync', () => {
  it('stores a session and its answers', async () => {
    const s = randomUUID();
    const res = await sync(siti.token, [
      sessionRecord(s),
      attemptRecord(randomUUID(), s, 'water', 'water', 0),
      attemptRecord(randomUUID(), s, 'milk', 'tea', 1),
    ]);
    expect(res.status).toBe(200);
    expect(res.body.accepted).toHaveLength(3);
    expect(res.body.rejected).toEqual([]);
    const stored = await prisma.learningSession.findUniqueOrThrow({ where: { id: s }, include: { attempts: true } });
    expect(stored.studentId).toBe(siti.id);
    expect(stored.attempts).toHaveLength(2);
    expect(stored.firstTryCorrect).toBe(1);
  });

  it('saves the level that was played', async () => {
    const s = randomUUID();
    await sync(siti.token, [sessionRecord(s, { area: 'learn', level: 1 })]);
    expect(await prisma.learningSession.findUniqueOrThrow({ where: { id: s } })).toMatchObject({ area: 'learn', level: 1 });
  });

  it('accepts a session saved offline by the old app (no area or level) as Learn with an empty level', async () => {
    const s = randomUUID();
    const old = sessionRecord(s, { endedAt: new Date().toISOString(), scriptedPlanId: null });
    expect(old.payload).not.toHaveProperty('area');
    expect(old.payload).not.toHaveProperty('level');
    const res = await sync(siti.token, [
      old,
      attemptRecord(randomUUID(), s, 'water', 'water', 0),
      attemptRecord(randomUUID(), s, 'milk', 'tea', 1),
    ]);
    expect(res.status).toBe(200);
    expect(res.body.accepted).toHaveLength(3);
    const stored = await prisma.learningSession.findUniqueOrThrow({ where: { id: s }, include: { attempts: true } });
    expect(stored).toMatchObject({ area: 'learn', level: null, unitId: drinksUnitId, firstTryCorrect: 1, starsEarned: 3 });
    expect(stored.attempts).toHaveLength(2);
  });

  it('refuses a level that is not built yet', async () => {
    expect((await sync(siti.token, [sessionRecord(randomUUID(), { area: 'learn', level: 3 })])).status).toBe(400);
  });

  it('stores a Numbers session: no unit, stars and score as usual, and never a mastery suggestion', async () => {
    const answer = (sessionId: string, target: string, first: string) => ({
      id: randomUUID(),
      type: 'attempt',
      payload: { sessionId, targetCardId: target, firstSelectedCardId: first, wrongTaps: target === first ? 0 : 1, responseMs: 900, createdAt: new Date().toISOString() },
    });
    const numbers = (id: string, extra = {}) =>
      sessionRecord(id, { unitId: null, area: 'numbers', level: 2, activityId: 'numbers', endedAt: new Date().toISOString(), ...extra });
    const suggestions = await prisma.masterySuggestion.count();
    const s = randomUUID();
    const res = await sync(siti.token, [numbers(s), answer(s, 'number:3', 'number:3'), answer(s, 'number:5', 'number:4')]);
    expect(res.body.rejected).toEqual([]);
    const stored = await prisma.learningSession.findUniqueOrThrow({ where: { id: s } });
    expect(stored).toMatchObject({ area: 'numbers', level: 2, unitId: null, firstTryCorrect: 1, starsEarned: 3 });
    expect(await prisma.masterySuggestion.count()).toBe(suggestions);

    // Not a number that is built, and a card is not a number (nor the other way round).
    const bad = await sync(siti.token, [answer(s, 'number:11', 'number:11'), answer(s, card.water, card.water)]);
    expect(bad.body.rejected).toHaveLength(2);
    const learn = randomUUID();
    expect((await sync(siti.token, [sessionRecord(learn), answer(learn, 'number:3', 'number:3')])).body.rejected).toHaveLength(1);
    expect((await sync(siti.token, [numbers(randomUUID(), { level: 6 })])).status).toBe(400);
  });

  it('is idempotent: sending the same batch twice stores everything once', async () => {
    const s = randomUUID();
    const batch = [sessionRecord(s), attemptRecord(randomUUID(), s, 'water', 'water', 0)];
    await sync(siti.token, batch);
    const again = await sync(siti.token, batch);
    expect(again.body.accepted).toHaveLength(2);
    expect(await prisma.learningSession.count({ where: { id: s } })).toBe(1);
    expect(await prisma.attempt.count({ where: { sessionId: s } })).toBe(1);
  });

  it('rejects an answer whose session has not arrived yet, and accepts it on retry', async () => {
    const s = randomUUID();
    const a = attemptRecord(randomUUID(), s, 'water', 'water', 0);
    const first = await sync(siti.token, [a]);
    expect(first.body.rejected.map((r: { id: string }) => r.id)).toEqual([a.id]);

    const retry = await sync(siti.token, [sessionRecord(s), a]);
    expect(retry.body.accepted).toEqual([s, a.id]);
  });

  it('decides "first-try correct" on the server, not from the tablet', async () => {
    const s = randomUUID();
    const a = attemptRecord(randomUUID(), s, 'water', 'milk', 0); // claims 0 wrong taps, but first tap was wrong
    await sync(siti.token, [sessionRecord(s), a]);
    const stored = await prisma.attempt.findUniqueOrThrow({ where: { id: a.id } });
    expect(stored.firstTryCorrect).toBe(false);
    expect(stored.hintLevel).toBe(1);
  });

  it('awards 1 star per answer plus 1 for finishing (recomputed by the server)', async () => {
    const s = randomUUID();
    await sync(siti.token, [
      sessionRecord(s),
      attemptRecord(randomUUID(), s, 'water', 'water', 0),
      attemptRecord(randomUUID(), s, 'milk', 'tea', 2),
    ]);
    expect((await prisma.learningSession.findUniqueOrThrow({ where: { id: s } })).starsEarned).toBe(2);
    await sync(siti.token, [sessionRecord(s, { endedAt: new Date().toISOString() })]);
    expect((await prisma.learningSession.findUniqueOrThrow({ where: { id: s } })).starsEarned).toBe(3);
  });

  it("does not let one child write into another child's session", async () => {
    const s = randomUUID();
    await sync(siti.token, [sessionRecord(s)]);
    const res = await sync(adam.token, [attemptRecord(randomUUID(), s, 'water', 'water', 0)]);
    expect(res.body.rejected[0].reason).toMatch(/another student/);
    expect(await prisma.attempt.count({ where: { sessionId: s } })).toBe(0);
  });

  it('rejects a session for a unit that is not assigned to the child', async () => {
    const fruit = await prisma.unit.findUniqueOrThrow({ where: { key: 'fruit' } });
    const s = randomUUID();
    const res = await sync(siti.token, [sessionRecord(s, { unitId: fruit.id })]);
    expect(res.body.rejected[0].reason).toMatch(/not assigned/);
  });

  it('uses up a scripted demo plan once its session is finished', async () => {
    const plan = await prisma.scriptedPlan.create({
      data: { studentId: siti.id, unitId: drinksUnitId, questions: '[]' },
    });
    const before = await request(app).get('/api/me/bundle').set(bearer(siti.token));
    expect(before.body.scriptedPlans.map((p: { id: string }) => p.id)).toContain(plan.id);

    const s = randomUUID();
    await sync(siti.token, [
      sessionRecord(s, { scriptedPlanId: plan.id, endedAt: new Date().toISOString() }),
      attemptRecord(randomUUID(), s, 'water', 'water', 0),
      attemptRecord(randomUUID(), s, 'milk', 'milk', 0),
    ]);
    const after = await request(app).get('/api/me/bundle').set(bearer(siti.token));
    expect(after.body.scriptedPlans.map((p: { id: string }) => p.id)).not.toContain(plan.id);
  });

  it('returns 400 for a malformed record', async () => {
    const res = await sync(siti.token, [{ id: randomUUID(), type: 'attempt', payload: { wrongTaps: 7 } }]);
    expect(res.status).toBe(400);
  });
});
