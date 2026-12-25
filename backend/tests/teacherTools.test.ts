/**
 * Teacher tools through the API (phase d):
 * - Sensory settings (Proposal Section 5, Step 1) reach the child's bundle
 * - unit assignment, adding/removing board cards directly
 * - the progress report for the Teacher Dashboard
 *
 * Uses a freshly enrolled student, so Adam's Section 5 demo data stays untouched.
 */
import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { prisma } from '../src/db';
import { app, bearer, teacherToken } from './helpers';

let teacher: string;
let studentId: string;
let child: string;
let unit: Record<string, string>;
let card: Record<string, string>;

const api = () => ({
  get: (p: string) => request(app).get(p).set(bearer(teacher)),
  patch: (p: string, b: unknown) => request(app).patch(p).set(bearer(teacher)).send(b as object),
  put: (p: string, b: unknown) => request(app).put(p).set(bearer(teacher)).send(b as object),
  post: (p: string, b: unknown) => request(app).post(p).set(bearer(teacher)).send(b as object),
  delete: (p: string) => request(app).delete(p).set(bearer(teacher)),
});

beforeAll(async () => {
  teacher = await teacherToken();
  const t = await prisma.user.findUniqueOrThrow({ where: { email: 'teacher@echolink.test' } });
  const u = await prisma.user.create({
    data: { role: 'CHILD', name: 'Tools Test Child', avatarUrl: '/media/avatars/adam.svg', studentProfile: { create: { teacherId: t.id } } },
  });
  studentId = u.id;
  child = (await request(app).post('/api/auth/child-login').send({ studentId })).body.token;
  unit = Object.fromEntries((await prisma.unit.findMany()).map((x) => [x.key, x.id]));
  card = Object.fromEntries((await prisma.card.findMany()).map((x) => [x.key, x.id]));
});

const bundle = async () => (await request(app).get('/api/me/bundle').set(bearer(child))).body;

describe('sensory settings (Step 1: configure the child)', () => {
  it("saves Adam's demo settings and the child's tablet receives them", async () => {
    const res = await api().patch(`/api/students/${studentId}/settings`, {
      volume: 0.3,
      maxVolume: 0.6,
      matchingChoices: 3,
      boardGrid: '2x2',
      labelsOn: true,
      animationsOn: false,
      language: 'ms',
      masteryThreshold: 0.9,
    });
    expect(res.status).toBe(200);
    expect(res.body.settings).toMatchObject({ volume: 0.3, maxVolume: 0.6, matchingChoices: 3, boardGrid: '2x2', masteryThreshold: 0.9 });

    const b = await bundle();
    expect(b.settings).toMatchObject({ volume: 0.3, maxVolume: 0.6, matchingChoices: 3, boardGrid: '2x2', animationsOn: false, language: 'ms' });
  });

  it('has background pictures on by default, and the teacher can turn them off', async () => {
    expect((await bundle()).settings.backgroundPictures).toBe(true);
    const res = await api().patch(`/api/students/${studentId}/settings`, { backgroundPictures: false });
    expect(res.status).toBe(200);
    expect(res.body.settings.backgroundPictures).toBe(false);
    expect((await bundle()).settings.backgroundPictures).toBe(false);
    await api().patch(`/api/students/${studentId}/settings`, { backgroundPictures: true });
  });

  it('accepts a partial change and keeps the other settings', async () => {
    const res = await api().patch(`/api/students/${studentId}/settings`, { labelsOn: false });
    expect(res.status).toBe(200);
    expect(res.body.settings).toMatchObject({ labelsOn: false, boardGrid: '2x2', volume: 0.3 });
  });

  it('saves when the word shows in Learn, and automatic pictures', async () => {
    const res = await api().patch(`/api/students/${studentId}/settings`, { showWord: 'never', matchingChoices: 0 });
    expect(res.status).toBe(200);
    expect((await bundle()).settings).toMatchObject({ showWord: 'never', matchingChoices: 0 });
  });

  it('never lets the volume go above the maximum (checked against the stored maximum too)', async () => {
    expect((await api().patch(`/api/students/${studentId}/settings`, { volume: 0.7 })).status).toBe(400);
    expect((await api().patch(`/api/students/${studentId}/settings`, { maxVolume: 0.2 })).status).toBe(400);
    expect((await api().patch(`/api/students/${studentId}/settings`, { volume: 0.2, maxVolume: 0.2 })).status).toBe(200);
  });

  it.each([
    [{ matchingChoices: 5 }],
    [{ showWord: 'sometimes' }],
    [{ learnLevel: 2 }], // levels are not a plain setting
    [{ boardGrid: '4x4' }],
    [{ language: 'fr' }],
    [{ masteryThreshold: 0.3 }],
    [{ volume: 2 }],
    [{ teacherId: 'someone-else' }], // not a setting: unknown fields are refused
  ])('rejects invalid settings %o with 400', async (body) => {
    expect((await api().patch(`/api/students/${studentId}/settings`, body)).status).toBe(400);
  });
});

describe('levels set by the teacher', () => {
  const setLevel = (body: object) => api().put(`/api/students/${studentId}/levels`, body);

  it('changes one area only, and the child gets it', async () => {
    expect((await setLevel({ area: 'numbers', level: 2 })).status).toBe(200);
    expect((await bundle()).settings).toMatchObject({ learnLevel: 1, numbersLevel: 2 });
    await setLevel({ area: 'numbers', level: 1 });
    expect((await bundle()).settings.numbersLevel).toBe(1);
  });

  it('closes a waiting suggestion for that area', async () => {
    const waiting = (area: string) => prisma.levelSuggestion.create({ data: { studentId, area, fromLevel: 1, toLevel: 2, evidence: '{}' } });
    const [n, l] = [await waiting('numbers'), await waiting('learn')];
    await setLevel({ area: 'numbers', level: 2 });
    const status = async (id: string) => (await prisma.levelSuggestion.findUniqueOrThrow({ where: { id } })).status;
    expect([await status(n.id), await status(l.id)]).toEqual(['SUPERSEDED', 'PENDING']);
    await prisma.levelSuggestion.deleteMany({ where: { studentId } });
  });

  it.each([[{ area: 'learn', level: 3 }], [{ area: 'numbers', level: 0 }], [{ area: 'talk', level: 1 }]])('refuses %o', async (body) => {
    expect((await setLevel(body)).status).toBe(400);
  });
});

describe('pictures from other units (Learn level 1)', () => {
  it('come from units the child does not have, and never include a card made by a teacher', async () => {
    await api().put(`/api/students/${studentId}/units`, { unitIds: [unit.fruit] });
    const teacherId = (await prisma.user.findUniqueOrThrow({ where: { email: 'teacher@echolink.test' } })).id;
    const own = await prisma.card.create({ data: { key: 'own-bottle', labelEn: 'my bottle', imageUrl: '/x.png', unitId: unit.drinks, createdById: teacherId } });
    const keys = (await bundle()).contrastCards.map((c: { key: string }) => c.key);
    await prisma.card.delete({ where: { id: own.id } });
    expect(keys).toContain('milk');
    expect(keys).not.toContain('apple');
    expect(keys).not.toContain('core-help');
    expect(keys).not.toContain('own-bottle');
  });
});

describe('unit assignment', () => {
  it('assigns units, and the child only sees those units', async () => {
    const res = await api().put(`/api/students/${studentId}/units`, { unitIds: [unit.fruit, unit.drinks] });
    expect(res.status).toBe(200);
    expect(res.body.units.map((u: { key: string }) => u.key).sort()).toEqual(['drinks', 'fruit']);

    await api().put(`/api/students/${studentId}/units`, { unitIds: [unit.drinks] });
    expect((await bundle()).units.map((u: { key: string }) => u.key)).toEqual(['drinks']);
  });

  it('rejects an unknown unit', async () => {
    expect((await api().put(`/api/students/${studentId}/units`, { unitIds: ['nope'] })).status).toBe(400);
  });
});

describe('board cards added directly by the teacher', () => {
  it('adds a card at the end of the board and the child sees it', async () => {
    await api().post(`/api/students/${studentId}/board-cards`, { cardId: card.water });
    const res = await api().post(`/api/students/${studentId}/board-cards`, { cardId: card.milk });
    expect(res.status).toBe(201);
    expect(res.body.map((c: { key: string }) => c.key)).toEqual(['water', 'milk']);
    expect(res.body[0].source).toBe('teacher');
    expect((await bundle()).boardCards.map((c: { key: string }) => c.key)).toEqual(['water', 'milk']);
  });

  it('adding the same card again does not move it', async () => {
    const res = await api().post(`/api/students/${studentId}/board-cards`, { cardId: card.water });
    expect(res.body.map((c: { key: string }) => c.key)).toEqual(['water', 'milk']);
  });

  it('refuses core-row cards (always on the board anyway)', async () => {
    expect((await api().post(`/api/students/${studentId}/board-cards`, { cardId: card['core-help'] })).status).toBe(400);
  });

  it('approves a pending mastery suggestion for that card at the same time', async () => {
    await prisma.masterySuggestion.create({ data: { studentId, cardId: card.banana, evidence: '{}' } });
    await api().post(`/api/students/${studentId}/board-cards`, { cardId: card.banana });
    const s = await prisma.masterySuggestion.findFirstOrThrow({ where: { studentId, cardId: card.banana } });
    expect(s.status).toBe('APPROVED');
  });

  it('removes a card; the others keep their order', async () => {
    const res = await api().delete(`/api/students/${studentId}/board-cards/${card.water}`);
    expect(res.status).toBe(200);
    expect(res.body.map((c: { key: string }) => c.key)).toEqual(['milk', 'banana']);
  });
});

describe('progress report', () => {
  beforeAll(async () => {
    // One finished Drinks session (water right first time, milk after one hint) and two sentences.
    const sessionId = randomUUID();
    const records = [
      {
        id: sessionId,
        type: 'session',
        payload: {
          unitId: unit.drinks,
          activityId: 'picture-matching',
          startedAt: new Date().toISOString(),
          endedAt: new Date().toISOString(),
          questionCount: 2,
        },
      },
      ...[
        [card.water, card.water, 0, 1200],
        [card.milk, card.tea, 1, 4000],
      ].map(([target, first, wrongTaps, responseMs]) => ({
        id: randomUUID(),
        type: 'attempt',
        payload: { sessionId, targetCardId: target, firstSelectedCardId: first, wrongTaps, responseMs, createdAt: new Date().toISOString() },
      })),
      ...[[card['core-i-want'], card.water], [card.water]].map((cardIds) => ({
        id: randomUUID(),
        type: 'aac',
        payload: { cardIds, sentenceText: 'x', language: 'en', createdAt: new Date().toISOString() },
      })),
    ];
    const res = await request(app).post('/api/sync').set(bearer(child)).send({ records });
    expect(res.body.rejected).toEqual([]);
  });

  it('reports accuracy, hints and response time per word, and AAC usage', async () => {
    const res = await api().get(`/api/students/${studentId}/progress`);
    expect(res.status).toBe(200);
    expect(res.body.summary).toMatchObject({ sessions: 1, completedSessions: 1, answers: 2, firstTryCorrect: 1, accuracy: 0.5, hinted: 1, sentences: 2, multiWordSentences: 1 });
    const words = Object.fromEntries(res.body.words.map((w: { label: string }) => [w.label, w]));
    expect(words.water).toMatchObject({ accuracy: 1, hinted: 0, medianResponseMs: 1200 });
    expect(words.milk).toMatchObject({ accuracy: 0, hinted: 1, medianResponseMs: 4000 });
    expect(res.body.aac.topCards[0]).toMatchObject({ label: 'water', count: 2 });
  });

  it("gives the child their own star total, the same number the teacher sees", async () => {
    const teacherView = (await api().get(`/api/students/${studentId}`)).body.starTotal;
    expect(teacherView).toBeGreaterThan(0);
    expect((await bundle()).starTotal).toBe(teacherView);
  });

  it('filters by period (?days=)', async () => {
    await prisma.learningSession.updateMany({ where: { studentId }, data: { startedAt: new Date(Date.now() - 40 * 86_400_000) } });
    const recent = await api().get(`/api/students/${studentId}/progress?days=30`);
    expect(recent.body.summary.sessions).toBe(0);
    expect((await api().get(`/api/students/${studentId}/progress`)).body.summary.sessions).toBe(1);
    expect((await api().get(`/api/students/${studentId}/progress?days=0`)).status).toBe(400);
  });
});
