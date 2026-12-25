/** The new built-in pictures: the same one everywhere, and never in place of a teacher's own. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { backendRoot } from '../src/config';
import { prisma } from '../src/db';
import { pictureUrl } from '../src/services/builtInPictures';
import { app, bearer, childToken, teacherToken } from './helpers';

const EXPECTED: Record<string, string> = {
  apple: 'apple', orange: 'orange', pear: 'pear', grape: 'grape', water: 'water', milk: 'milk',
  banana: 'banana', mango: 'mango', watermelon: 'watermelon', pineapple: 'pineapple', papaya: 'papaya', 'orange-juice': 'orange-juice', tea: 'tea', 'hot-chocolate': 'hot-chocolate', 'coconut-water': 'coconut-water', 'lime-juice': 'lime-juice-2', 'soy-milk': 'soy-milk',
  'core-i-want': 'want', 'core-help': 'help', 'core-toilet': 'toilet', 'core-more': 'more', 'core-stop': 'stop',
};

type Shown = { key: string; imageUrl: string };
let adam: { token: string; id: string };
let teacher: string;
beforeAll(async () => {
  adam = await childToken('Adam');
  teacher = await teacherToken();
});
const get = async (url: string, token: string) => (await request(app).get(url).set(bearer(token))).body;
function check(cards: Shown[]) {
  for (const c of cards) if (EXPECTED[c.key]) expect(c.imageUrl, c.key).toBe(`/media/pictures/${EXPECTED[c.key]}.svg`);
}

describe('built-in pictures', () => {
  it('every built-in card has its new picture', async () => {
    const cards = await prisma.card.findMany({ where: { createdById: null, NOT: { key: { startsWith: 'own-' } } } });
    expect(cards.map((c) => c.key).sort()).toEqual(Object.keys(EXPECTED).sort());
    for (const c of cards) {
      const url = pictureUrl(c.imageUrl);
      expect(url, c.key).toBe(`/media/pictures/${EXPECTED[c.key]}.svg`);
      expect(existsSync(join(backendRoot, url)), url).toBe(true);
    }
  });

  it('are the same in Learn, Talk, the content library, the board editor and reports', async () => {
    const bundle = await get('/api/me/bundle', adam.token);
    const learn: Shown[] = [...bundle.units.flatMap((u: { cards: Shown[] }) => u.cards), ...bundle.contrastCards];
    const talk: Shown[] = [...bundle.coreCards, ...bundle.boardCards];
    expect([...learn, ...talk].filter((c) => EXPECTED[c.key]).length).toBeGreaterThanOrEqual(22);
    check(learn);
    check(talk);
    check((await get('/api/content/library', teacher)).cards);
    check(await get(`/api/students/${adam.id}/board-cards`, teacher));
    const report = await get(`/api/students/${adam.id}/progress`, teacher);
    expect(report.words.find((w: { label: string }) => w.label === 'apple').imageUrl).toBe('/media/pictures/apple.svg');
  });

  it("never replaces a teacher's picture, whatever its name", () => {
    for (const url of ['/media/uploads/apple.png', 'https://res.cloudinary.com/demo/image/upload/media/images/apple.png', '/media/images/my-apple.png', '/media/uploads/banana.png', '/x/media/images/apple.png']) {
      expect(pictureUrl(url)).toBe(url);
    }
  });

  it('leaves the stored address and the card id alone', async () => {
    const stored = await prisma.card.findFirstOrThrow({ where: { key: 'apple' } });
    expect(stored.imageUrl).toBe('/media/images/apple.png');
    const bundle = await get('/api/me/bundle', adam.token);
    expect(bundle.units[0].cards.find((c: Shown) => c.key === 'apple').id).toBe(stored.id);
  });

  it('are served as pictures', async () => {
    const res = await request(app).get('/media/pictures/apple.svg');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/image\/svg/);
  });
});
