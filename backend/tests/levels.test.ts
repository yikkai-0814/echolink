/**
 * "Move up" / "Not yet", through the real API:
 *   sync finished sessions -> suggestion for the child's teacher -> decision.
 */
import { randomUUID } from 'node:crypto';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db';
import { app, bearer, childToken, staffToken, teacherToken } from './helpers';

let siti: { token: string; id: string };
let teacher: string;
let otherTeacher: string;
let unitId: string;
let tea: string;
let milk: string;

const minutes = (n: number) => new Date(Date.now() + n * 60_000);
interface Play {
  area?: 'learn' | 'numbers';
  level?: number;
  right?: number;
  at: Date;
  finished?: boolean;
}

/** Sync one session of 5 questions, `right` of them right on the first tap. */
async function play({ area = 'numbers', level = 1, right = 5, at, finished = true }: Play) {
  const id = randomUUID();
  const [good, wrong] = area === 'numbers' ? ['number:3', 'number:2'] : [tea, milk];
  const records = [
    {
      id,
      type: 'session',
      payload: {
        area,
        level,
        ...(area === 'learn' && { unitId }),
        activityId: area === 'numbers' ? 'numbers' : 'picture-matching',
        startedAt: at.toISOString(),
        endedAt: finished ? at.toISOString() : null,
        questionCount: 5,
      },
    },
    ...Array.from({ length: 5 }, (_, i) => ({
      id: randomUUID(),
      type: 'attempt',
      payload: { sessionId: id, targetCardId: good, firstSelectedCardId: i < right ? good : wrong, wrongTaps: i < right ? 0 : 1, responseMs: 900, createdAt: at.toISOString() },
    })),
  ];
  const res = await request(app).post('/api/sync').set(bearer(siti.token)).send({ records });
  expect(res.body.rejected).toEqual([]);
  return records;
}
const list = async (token = teacher) => (await request(app).get('/api/levels/suggestions').set(bearer(token))).body;
const decide = (id: string, action: 'approve' | 'reject', token = teacher) => request(app).post(`/api/levels/suggestions/${id}/${action}`).set(bearer(token));
const levels = () => prisma.studentProfile.findUniqueOrThrow({ where: { userId: siti.id }, select: { learnLevel: true, numbersLevel: true } });

beforeAll(async () => {
  siti = await childToken('Siti');
  teacher = await teacherToken();
  await prisma.user.upsert({
    where: { email: 'levels.other@echolink.test' },
    update: { active: true },
    create: { role: 'TEACHER', name: 'Cikgu Lain', email: 'levels.other@echolink.test', passwordHash: await bcrypt.hash('other123', 4) },
  });
  otherTeacher = await staffToken('levels.other@echolink.test', 'other123');
  unitId = (await prisma.unit.findFirstOrThrow({ where: { key: 'drinks' } })).id;
  tea = (await prisma.card.findFirstOrThrow({ where: { key: 'tea' } })).id;
  milk = (await prisma.card.findFirstOrThrow({ where: { key: 'milk' } })).id;
});

beforeEach(async () => {
  await prisma.levelSuggestion.deleteMany({ where: { studentId: siti.id } });
  await prisma.learningSession.deleteMany({ where: { studentId: siti.id } });
  await prisma.studentProfile.update({ where: { userId: siti.id }, data: { learnLevel: 1, numbersLevel: 1 } });
});

describe('suggesting the next level', () => {
  it('after 3 good finished sessions, once, for that area only, with the result', async () => {
    await play({ at: minutes(-50), right: 4 });
    await play({ at: minutes(-40), right: 4 });
    await play({ at: minutes(-35), finished: false });
    expect(await list()).toEqual([]);
    const last = await play({ at: minutes(-30) });
    await request(app).post('/api/sync').set(bearer(siti.token)).send({ records: last }); // re-sent

    expect(await list()).toMatchObject([
      { student: { id: siti.id, name: 'Siti' }, area: 'numbers', toLevel: 2, evidence: { answers: 15, firstTryCorrect: 13 } },
    ]);
    expect(await levels()).toEqual({ learnLevel: 1, numbersLevel: 1 }); // only suggested
    const students = (await request(app).get('/api/students').set(bearer(teacher))).body;
    expect(students.find((s: { id: string }) => s.id === siti.id).pendingSuggestions).toBeGreaterThanOrEqual(1);
  });

  it('works for Learn level 1, and for sessions that arrive late and out of order', async () => {
    await play({ area: 'learn', at: minutes(-10) });
    await play({ area: 'learn', at: minutes(-30) });
    await play({ area: 'learn', at: minutes(-20) });
    expect(await list()).toMatchObject([{ area: 'learn', toLevel: 2 }]);
  });

  it('follows newer sessions: the result is updated, and withdrawn when no longer ready', async () => {
    for (const m of [-50, -40, -30]) await play({ at: minutes(m) });
    const [first] = await list();
    await play({ at: minutes(-20), right: 3 });
    expect(await list()).toMatchObject([{ id: first.id, evidence: { firstTryCorrect: 13 } }]);
    await play({ at: minutes(-10), right: 0 });
    expect(await list()).toEqual([]);
  });

  it('never above the highest level', async () => {
    await prisma.studentProfile.update({ where: { userId: siti.id }, data: { numbersLevel: 2 } });
    for (const m of [-50, -40, -30]) await play({ at: minutes(m), level: 2 });
    expect(await list()).toEqual([]);
  });
});

describe('the teacher decides', () => {
  const ready = async () => {
    for (const m of [-50, -40, -30]) await play({ at: minutes(m) });
    return (await list())[0].id as string;
  };

  it('"Move up" changes that level only, reaches the child, and can be decided once', async () => {
    const id = await ready();
    expect((await decide(id, 'approve')).body).toEqual({ id, status: 'APPROVED' });
    expect(await levels()).toEqual({ learnLevel: 1, numbersLevel: 2 });
    const bundle = await request(app).get('/api/me/bundle').set(bearer(siti.token));
    expect(bundle.body.settings.numbersLevel).toBe(2);
    expect((await decide(id, 'approve')).status).toBe(409);
    expect((await decide(id, 'reject')).status).toBe(409);
    expect(await levels()).toEqual({ learnLevel: 1, numbersLevel: 2 });
    expect(await list()).toEqual([]);
  });

  it('"Not yet" keeps the level, and asks again only after 3 new good sessions', async () => {
    expect((await decide(await ready(), 'reject')).status).toBe(200);
    expect(await levels()).toEqual({ learnLevel: 1, numbersLevel: 1 });
    await play({ at: minutes(1) });
    await play({ at: minutes(2) });
    expect(await list()).toEqual([]);
    await play({ at: minutes(3) });
    expect(await list()).toHaveLength(1);
  });

  it('another teacher neither sees nor decides it, and a child cannot either', async () => {
    const id = await ready();
    expect(await list(otherTeacher)).toEqual([]);
    expect((await decide(id, 'approve', otherTeacher)).status).toBe(404);
    expect((await decide(id, 'approve', siti.token)).status).toBe(403);
    expect(await levels()).toEqual({ learnLevel: 1, numbersLevel: 1 });
  });

  it('setting the level directly closes the suggestion', async () => {
    const id = await ready();
    await request(app).put(`/api/students/${siti.id}/levels`).set(bearer(teacher)).send({ area: 'numbers', level: 2 });
    expect(await list()).toEqual([]);
    expect((await decide(id, 'approve')).status).toBe(409);
    expect((await levels()).numbersLevel).toBe(2);
  });
});
