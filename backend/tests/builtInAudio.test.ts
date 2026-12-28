/**
 * Bahasa Melayu recordings on a database that was seeded before they existed
 * (the live one): found by name, without changing the database.
 */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { prisma } from '../src/db';
import { config } from '../src/config';
import { app, bearer, childToken, teacherToken } from './helpers';

interface Card { id: string; key: string; label: string; wordAudioUrl: string | null; promptAudioUrl: string | null; isCore: boolean }
const exists = (url: string | null) => !!url && existsSync(join(config.mediaDir, url.replace('/media/', '')));

let siti: { token: string; id: string };
let packId: string;
const bundle = async () => (await request(app).get('/api/me/bundle').set(bearer(siti.token))).body;

beforeAll(async () => {
  siti = await childToken('Siti');
  packId = (await prisma.voicePack.findUniqueOrThrow({ where: { key: 'ms-default' } })).id;
  await prisma.audioClip.deleteMany({ where: { voicePackId: packId } });
});

describe('Malay recordings', () => {
  it('a Malay child gets a recording for every built-in word, question and phrase', async () => {
    const b = await bundle();
    expect(b.settings.language).toBe('ms');
    const cards: Card[] = [...b.coreCards, ...b.boardCards, ...b.contrastCards, ...b.units.flatMap((u: { cards: Card[] }) => u.cards)];
    expect(cards.length).toBeGreaterThan(10);
    for (const c of cards) {
      expect(c.wordAudioUrl, c.key).toContain('/media/audio/ms-default/');
      expect(exists(c.wordAudioUrl), c.key).toBe(true);
      if (!c.isCore) expect(exists(c.promptAudioUrl), c.key).toBe(true);
    }
    for (const p of Object.values(b.phrases) as Array<{ audioUrl: string | null }>) expect(exists(p.audioUrl)).toBe(true);
    expect((await request(app).get(cards[0].wordAudioUrl!)).status).toBe(200);
  });

  it('a recording in the database comes first', async () => {
    const water = await prisma.card.findUniqueOrThrow({ where: { key: 'water' } });
    const clip = await prisma.audioClip.create({ data: { voicePackId: packId, cardId: water.id, kind: 'word', url: '/media/uploads/own-voice.webm' } });
    const all = (await bundle()).units.flatMap((u: { cards: Card[] }) => u.cards) as Card[];
    expect(all.find((c) => c.key === 'water')?.wordAudioUrl).toBe('/media/uploads/own-voice.webm');
    await prisma.audioClip.delete({ where: { id: clip.id } });
  });

  it("a teacher's own card never gets a built-in recording", async () => {
    const teacher = await teacherToken();
    const { userId } = await prisma.studentProfile.findFirstOrThrow({ select: { teacherId: true, userId: true } });
    const owner = (await prisma.studentProfile.findUniqueOrThrow({ where: { userId } })).teacherId;
    const apple = await prisma.card.findUniqueOrThrow({ where: { key: 'apple' } });
    const audioOf = async () => (await request(app).get('/api/content/library').set(bearer(teacher))).body.cards.find((c: { id: string }) => c.id === apple.id).audio.ms;
    expect(exists((await audioOf()).word)).toBe(true);
    await prisma.card.update({ where: { id: apple.id }, data: { createdById: owner } });
    expect(await audioOf()).toEqual({ word: null, prompt: null });
    await prisma.card.update({ where: { id: apple.id }, data: { createdById: null } });
  });
});
