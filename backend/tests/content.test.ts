/**
 * Content Builder (Proposal Module 6) through the API, plus the upload
 * safety check (mediaStore.sniffMedia).
 *
 * Uploads land in tests/.uploads (see vitest.config.ts), never in media/.
 */
import { randomUUID } from 'node:crypto';
import { existsSync, readdirSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { prisma } from '../src/db';
import { config } from '../src/config';
import { sniffMedia } from '../src/services/mediaStore';
import { slugify } from '../src/services/contentService';
import { MAX_UPLOAD_BYTES } from '../src/middleware/upload';
import { adminToken, app, bearer, staffToken, teacherToken } from './helpers';

// Smallest byte patterns that identify each format (the rest is padding).
const pad = (head: number[] | string) => Buffer.concat([Buffer.from(head as never), Buffer.alloc(32)]);
const PNG = pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPG = pad([0xff, 0xd8, 0xff, 0xe0]);
const WEBM = pad([0x1a, 0x45, 0xdf, 0xa3]);
const M4A = Buffer.concat([Buffer.from([0, 0, 0, 0x20]), Buffer.from('ftypM4A '), Buffer.alloc(32)]);
const HTML = Buffer.from('<html><script>alert(1)</script></html>          ');
const SVG = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');

let teacher: string;
let otherTeacher: string;
let admin: string;
let foodFolder: string;
let fruitUnit: string;

const uploadCount = () => (existsSync(config.uploadsDir) ? readdirSync(config.uploadsDir).length : 0);

beforeAll(async () => {
  teacher = await teacherToken();
  admin = await adminToken();
  await prisma.user.upsert({
    where: { email: 'content.other@echolink.test' },
    update: { active: true },
    create: { role: 'TEACHER', name: 'Cikgu Content', email: 'content.other@echolink.test', passwordHash: await bcrypt.hash('other123', 4) },
  });
  otherTeacher = await staffToken('content.other@echolink.test', 'other123');
  foodFolder = (await prisma.boardFolder.findUniqueOrThrow({ where: { key: 'food-drinks' } })).id;
  fruitUnit = (await prisma.unit.findUniqueOrThrow({ where: { key: 'fruit' } })).id;
});

describe('upload type check (the bytes decide, not the file name)', () => {
  it.each([
    [PNG, 'image', 'png'],
    [JPG, 'image', 'jpg'],
    [WEBM, 'audio', 'webm'],
    [M4A, 'audio', 'm4a'],
    [pad('OggS'), 'audio', 'ogg'],
    [pad('ID3'), 'audio', 'mp3'],
  ] as const)('recognises %#: %s -> %s', (bytes, kind, ext) => {
    expect(sniffMedia(bytes, kind)).toBe(ext);
  });

  it('refuses HTML, SVG and pictures sent as audio (or audio as pictures)', () => {
    expect(sniffMedia(HTML, 'image')).toBeNull();
    expect(sniffMedia(SVG, 'image')).toBeNull();
    expect(sniffMedia(PNG, 'audio')).toBeNull();
    expect(sniffMedia(WEBM, 'image')).toBeNull();
  });

  it('makes safe keys from labels', () => {
    expect(slugify('Orange juice!')).toBe('orange-juice');
    expect(slugify('Botol air Adam')).toBe('botol-air-adam');
    expect(slugify('***')).toBe('item');
  });
});

describe('Content Builder', () => {
  let cardId: string;

  it('creates a unit', async () => {
    const res = await request(app).post('/api/content/units').set(bearer(teacher)).send({ nameEn: 'Classroom', nameMs: 'Bilik darjah' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ nameEn: 'Classroom', nameMs: 'Bilik darjah' });
    const again = await request(app).post('/api/content/units').set(bearer(teacher)).send({ nameEn: 'Classroom' });
    expect(again.status).toBe(409);
  });

  it("creates a card from a photo and the teacher's voice recordings", async () => {
    const res = await request(app)
      .post('/api/content/cards')
      .set(bearer(teacher))
      .field('labelEn', 'my water bottle')
      .field('folderId', foodFolder)
      .field('unitId', fruitUnit)
      .attach('image', PNG, { filename: 'bottle.png', contentType: 'image/png' })
      .attach('wordAudio', WEBM, { filename: 'word.webm', contentType: 'audio/webm' })
      .attach('promptAudio', M4A, { filename: 'prompt.m4a', contentType: 'audio/mp4' });
    expect(res.status).toBe(201);
    cardId = res.body.id;
    expect(res.body.imageUrl).toMatch(/^\/media\/uploads\/[0-9a-f-]{36}\.png$/);

    // The picture is served back from /media/uploads.
    const img = await request(app).get(res.body.imageUrl);
    expect(img.status).toBe(200);
    expect(img.headers['content-type']).toBe('image/png');
  });

  it('a child with the unit gets the new card with the recordings instead of text-to-speech', async () => {
    const avatars = await request(app).get('/api/auth/avatars');
    const adam = avatars.body.find((a: { firstName: string }) => a.firstName === 'Adam');
    const token = (await request(app).post('/api/auth/child-login').send({ studentId: adam.id })).body.token;
    const bundle = (await request(app).get('/api/me/bundle').set(bearer(token))).body;
    const card = bundle.units.find((u: { key: string }) => u.key === 'fruit').cards.find((c: { id: string }) => c.id === cardId);
    expect(card.wordAudioUrl).toMatch(/\.webm$/);
    expect(card.promptAudioUrl).toMatch(/\.m4a$/);
  });

  it('shows the card in the library with who made it and who may change its audio', async () => {
    const mine = (await request(app).get('/api/content/library').set(bearer(teacher))).body.cards.find((c: { id: string }) => c.id === cardId);
    expect(mine).toMatchObject({ labelEn: 'my water bottle', canEdit: true, createdBy: { name: 'Cikgu Aina' } });
    const theirs = (await request(app).get('/api/content/library').set(bearer(otherTeacher))).body.cards.find((c: { id: string }) => c.id === cardId);
    expect(theirs.canEdit).toBe(false);
  });

  it('refuses a duplicate card name in the same unit (409)', async () => {
    const res = await request(app)
      .post('/api/content/cards')
      .set(bearer(teacher))
      .field('labelEn', 'my water bottle')
      .field('folderId', foodFolder)
      .field('unitId', fruitUnit)
      .attach('image', PNG, 'bottle.png');
    expect(res.status).toBe(409);
  });

  it('refuses a web page disguised as a picture, and saves no file', async () => {
    const before = uploadCount();
    const res = await request(app)
      .post('/api/content/cards')
      .set(bearer(teacher))
      .field('labelEn', 'sneaky')
      .field('folderId', foodFolder)
      .attach('image', HTML, { filename: 'photo.png', contentType: 'image/png' });
    expect(res.status).toBe(400);
    expect(uploadCount()).toBe(before);
  });

  it('refuses a card without a picture or a folder', async () => {
    expect((await request(app).post('/api/content/cards').set(bearer(teacher)).field('labelEn', 'x').field('folderId', foodFolder)).status).toBe(400);
    expect((await request(app).post('/api/content/cards').set(bearer(teacher)).field('labelEn', 'x').attach('image', PNG, 'a.png')).status).toBe(400);
  });

  it('refuses files over the size limit (413)', async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(MAX_UPLOAD_BYTES)]);
    const res = await request(app).post('/api/content/cards').set(bearer(teacher)).field('labelEn', 'big').field('folderId', foodFolder).attach('image', big, 'big.png');
    expect(res.status).toBe(413);
  });

  it("only the card's maker or an admin can re-record it", async () => {
    const send = (token: string) =>
      request(app).put(`/api/content/cards/${cardId}/audio`).set(bearer(token)).field('kind', 'word').field('language', 'ms').attach('audio', WEBM, 'w.webm');
    expect((await send(otherTeacher)).status).toBe(403);
    expect((await send(teacher)).status).toBe(200);
    expect((await send(admin)).status).toBe(200);

    const lib = (await request(app).get('/api/content/library').set(bearer(teacher))).body;
    expect(lib.cards.find((c: { id: string }) => c.id === cardId).audio.ms.word).toMatch(/\.webm$/);
  });

  it('replacing a recording deletes the old uploaded file', async () => {
    const clip = await prisma.audioClip.findFirstOrThrow({ where: { cardId, kind: 'word', voicePack: { key: 'en-default' } } });
    const oldFile = clip.url.split('/').pop()!;
    await request(app).put(`/api/content/cards/${cardId}/audio`).set(bearer(teacher)).field('kind', 'word').field('language', 'en').attach('audio', WEBM, 'w.webm');
    expect(readdirSync(config.uploadsDir)).not.toContain(oldFile);
  });

  it('lets an admin add a Bahasa Melayu recording to a seeded core card (fixes the TTS fallback)', async () => {
    const core = await prisma.card.findUniqueOrThrow({ where: { key: 'core-help' } });
    const res = await request(app)
      .put(`/api/content/cards/${core.id}/audio`)
      .set(bearer(admin))
      .field('kind', 'word')
      .field('language', 'ms')
      .attach('audio', M4A, 'tolong.m4a');
    expect(res.status).toBe(200);
    // and a teacher can't change a shared seeded card
    const t = await request(app).put(`/api/content/cards/${core.id}/audio`).set(bearer(teacher)).field('kind', 'word').field('language', 'ms').attach('audio', M4A, 'x.m4a');
    expect(t.status).toBe(403);
  });
});

describe('Edit and delete a card', () => {
  type LibCard = { id: string; labelEn: string; folderId: string; canEdit: boolean; boardCount: number };
  const library = async (token: string) => (await request(app).get('/api/content/library').set(bearer(token))).body as { cards: LibCard[]; folders: Array<{ id: string; nameEn: string; cardCount: number }> };
  const add = async (labelEn: string, unitId = '') => {
    const res = await request(app).post('/api/content/cards').set(bearer(teacher)).field('labelEn', labelEn).field('folderId', foodFolder).field('unitId', unitId).attach('image', PNG, 'a.png').attach('wordAudio', WEBM, 'w.webm');
    expect(res.status).toBe(201);
    return res.body as { id: string; imageUrl: string };
  };
  const edit = (token: string, id: string, labelEn: string, folderId = foodFolder, unitId = '') =>
    request(app).patch(`/api/content/cards/${id}`).set(bearer(token)).field('labelEn', labelEn).field('labelMs', '').field('folderId', folderId).field('unitId', unitId);
  const adam = async () => {
    const id = (await request(app).get('/api/auth/avatars')).body.find((a: { firstName: string }) => a.firstName === 'Adam').id as string;
    const token = (await request(app).post('/api/auth/child-login').send({ studentId: id })).body.token as string;
    return { id, token };
  };
  const file = (url: string) => url.split('/').pop()!;

  it('changes the name, category and picture, and keeps the id and the place on a board', async () => {
    const card = await add('cup');
    const { id: studentId, token } = await adam();
    await request(app).post(`/api/students/${studentId}/board-cards`).set(bearer(teacher)).send({ cardId: card.id });
    const folder = (await request(app).post('/api/content/folders').set(bearer(teacher)).send({ nameEn: 'Kitchen', nameMs: 'Dapur' })).body;

    const res = await edit(teacher, card.id, 'red cup', folder.id).attach('image', JPG, 'b.jpg');
    expect(res.status).toBe(200);
    expect(readdirSync(config.uploadsDir)).not.toContain(file(card.imageUrl));

    const bundle = (await request(app).get('/api/me/bundle').set(bearer(token))).body;
    expect(bundle.boardCards.find((c: { id: string }) => c.id === card.id)).toMatchObject({ label: 'red cup', folderId: folder.id, imageUrl: res.body.imageUrl });
    expect(bundle.folders.at(-1)).toMatchObject({ id: folder.id, name: 'Kitchen' });
  });

  it('without a new picture the old one stays', async () => {
    const card = await add('plate');
    expect((await edit(teacher, card.id, 'big plate')).body.imageUrl).toBe(card.imageUrl);
  });

  it("another teacher can't change or delete it; an admin can; nobody changes the core row", async () => {
    const card = await add('spoon');
    expect((await edit(otherTeacher, card.id, 'x')).status).toBe(403);
    expect((await request(app).delete(`/api/content/cards/${card.id}`).set(bearer(otherTeacher))).status).toBe(403);
    expect((await edit(admin, card.id, 'big spoon')).status).toBe(200);
    const core = await prisma.card.findUniqueOrThrow({ where: { key: 'core-help' } });
    expect((await edit(admin, core.id, 'x')).status).toBe(400);
    expect((await request(app).delete(`/api/content/cards/${core.id}`).set(bearer(admin))).status).toBe(400);
  });

  it('refuses the name of another card in the same unit, but keeps its own', async () => {
    const card = await add('fork');
    await add('knife');
    expect((await edit(teacher, card.id, 'knife')).status).toBe(409);
    expect((await edit(teacher, card.id, 'fork')).status).toBe(200);
  });

  it('a deleted card leaves the library, Learn and Talk, but reports and late answers still work', async () => {
    const card = await add('kiwi', fruitUnit);
    const clip = await prisma.audioClip.findFirstOrThrow({ where: { cardId: card.id } });
    const { id: studentId, token } = await adam();
    await request(app).post(`/api/students/${studentId}/board-cards`).set(bearer(teacher)).send({ cardId: card.id });
    expect((await library(teacher)).cards.find((c) => c.id === card.id)?.boardCount).toBe(1);

    expect((await request(app).delete(`/api/content/cards/${card.id}`).set(bearer(teacher))).status).toBe(204);
    expect((await library(admin)).cards.some((c) => c.id === card.id)).toBe(false);
    const bundle = (await request(app).get('/api/me/bundle').set(bearer(token))).body;
    expect(JSON.stringify(bundle)).not.toContain(card.id);
    expect(readdirSync(config.uploadsDir)).not.toContain(file(clip.url));

    // A tablet that was offline sends its answers now: accepted, never suggested for the board.
    const records = [1, 2, 3].flatMap((n) => {
      const sessionId = randomUUID();
      const at = new Date(Date.now() - n * 60_000).toISOString();
      return [
        { id: sessionId, type: 'session', payload: { area: 'learn', level: 2, unitId: fruitUnit, activityId: 'picture-matching', startedAt: at, endedAt: at, questionCount: 1 } },
        { id: randomUUID(), type: 'attempt', payload: { sessionId, targetCardId: card.id, firstSelectedCardId: card.id, wrongTaps: 0, responseMs: 900, createdAt: at } },
      ];
    });
    const sync = await request(app).post('/api/sync').set(bearer(token)).send({ records });
    expect(sync.status).toBe(200);
    expect(sync.body.rejected).toEqual([]);
    expect(await prisma.masterySuggestion.count({ where: { cardId: card.id, status: 'PENDING' } })).toBe(0);
    const report = JSON.stringify((await request(app).get(`/api/students/${studentId}/progress`).set(bearer(teacher))).body);
    expect(report).toContain('"label":"kiwi"');

    // Gone for everyone: it can't be changed, added or deleted again, and its name is free.
    expect((await edit(teacher, card.id, 'kiwi')).status).toBe(404);
    expect((await request(app).post(`/api/students/${studentId}/board-cards`).set(bearer(teacher)).send({ cardId: card.id })).status).toBe(400);
    await add('kiwi', fruitUnit);
  });
});

describe('Talk categories', () => {
  it('adds one at the end, refuses the same name, and deletes only an empty one', async () => {
    const made = await request(app).post('/api/content/folders').set(bearer(teacher)).send({ nameEn: 'Numbers', nameMs: 'Nombor' });
    expect(made.status).toBe(201);
    expect((await request(app).post('/api/content/folders').set(bearer(teacher)).send({ nameEn: 'numbers' })).status).toBe(409);
    const folders = (await request(app).get('/api/content/library').set(bearer(teacher))).body.folders;
    expect(folders.at(-1)).toMatchObject({ nameEn: 'Numbers', cardCount: 0 });

    const remove = (id: string) => request(app).delete(`/api/content/folders/${id}`).set(bearer(teacher));
    expect((await remove(foodFolder)).status).toBe(409);
    expect((await remove(made.body.id)).status).toBe(204);
    expect((await remove(made.body.id)).status).toBe(404);
  });
});
