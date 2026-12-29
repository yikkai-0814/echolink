/**
 * Seeds the database from the JSON files in prisma/seed-data/.
 *
 * Everything the demo needs is data here, not code: folders, units, cards,
 * voice packs, accounts, Adam's earlier sessions and the scripted demo plan.
 *
 * Run with `npm run db:seed` (or automatically by `npm run setup` / `db:reset`).
 * The tests call seedDatabase() directly against a separate test database.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import type { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { computeSessionStars } from '../src/services/starRules';
import { backendRoot } from '../src/config';

// From backendRoot (not this file's folder), so it also works inside the bundled server.
const dataDir = join(backendRoot, 'prisma', 'seed-data');
const mediaDir = join(backendRoot, 'media');

const readJson = <T>(file: string): T => JSON.parse(readFileSync(join(dataDir, file), 'utf8')) as T;

type CardSeed = {
  key: string;
  labelEn: string;
  labelMs?: string;
  folder?: string;
  coreOrder?: number;
  image?: string;
  symbol?: { source: string; id: number };
};
type StudentSeed = {
  key: string;
  name: string;
  avatar: string;
  /** The child's illustrated animal (avatarAnimals.ts), so it is the same after every reset. */
  animal: string;
  teacherEmail: string;
  settings: Record<string, unknown>;
  units: string[];
  boardCards: string[];
};

// Audio files are matched by name: word-apple.wav, prompt-apple.mp3, phrase-try_again.wav ...
// If both an .mp3 and a .wav exist, the .mp3 (a real recording) wins.
const AUDIO_EXT_PRIORITY = ['.mp3', '.m4a', '.ogg', '.webm', '.wav'];

function findAudioFile(packKey: string, baseName: string): string | null {
  const folder = join(mediaDir, 'audio', packKey);
  if (!existsSync(folder)) return null;
  const files = readdirSync(folder);
  for (const ext of AUDIO_EXT_PRIORITY) {
    if (files.includes(baseName + ext)) return `/media/audio/${packKey}/${baseName}${ext}`;
  }
  return null;
}

function imageUrlFor(card: CardSeed): string {
  return `/media/images/${card.image ?? `${card.key}.svg`}`;
}

/** Attribution stored with each card (licence evidence lives with the data). */
function imageCreditFor(card: CardSeed): string {
  if (card.symbol?.source === 'arasaac') return `ARASAAC #${card.symbol.id} (Sergio Palao, Gobierno de Aragón, CC BY-NC-SA 4.0)`;
  if (card.image) return 'Own photo';
  return 'EchoLink placeholder';
}

/**
 * `passwords`: replace the demo passwords of the seeded teacher and admin
 * accounts (production: from SEED_TEACHER_PASSWORD / SEED_ADMIN_PASSWORD, see
 * src/services/autoSeed.ts). Without it the demo passwords from users.json
 * are used (local development and tests).
 */
export async function seedDatabase(
  prisma: PrismaClient,
  options: { demoMode: boolean; passwords?: { teacher: string; admin: string } },
) {
  // 1. Clear existing rows (children first) so the seed can be re-run safely.
  await prisma.$transaction([
    prisma.attempt.deleteMany(),
    prisma.learningSession.deleteMany(),
    prisma.aacEvent.deleteMany(),
    prisma.masterySuggestion.deleteMany(),
    prisma.scriptedPlan.deleteMany(),
    prisma.unlockedCard.deleteMany(),
    prisma.unitAssignment.deleteMany(),
    prisma.audioClip.deleteMany(),
    prisma.voicePack.deleteMany(),
    prisma.card.deleteMany(),
    prisma.uploadedFile.deleteMany(),
    prisma.unit.deleteMany(),
    prisma.boardFolder.deleteMany(),
    prisma.studentProfile.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  // 2. Board folders and learning units.
  const folderIds: Record<string, string> = {};
  for (const f of readJson<Array<{ key: string; nameEn: string; nameMs: string; sortOrder: number }>>('folders.json')) {
    folderIds[f.key] = (await prisma.boardFolder.create({ data: f })).id;
  }
  const unitIds: Record<string, string> = {};
  for (const u of readJson<Array<{ key: string; nameEn: string; nameMs: string; sortOrder: number }>>('units.json')) {
    unitIds[u.key] = (await prisma.unit.create({ data: u })).id;
  }

  // 3. Cards: the fixed core row, then each unit's vocabulary.
  const cardsFile = readJson<{ core: CardSeed[]; units: Record<string, CardSeed[]> }>('cards.json');
  const cardIds: Record<string, string> = {};
  const allCards: CardSeed[] = [];
  for (const c of cardsFile.core) {
    const card = await prisma.card.create({
      data: {
        key: c.key,
        labelEn: c.labelEn,
        labelMs: c.labelMs,
        imageUrl: imageUrlFor(c),
        imageCredit: imageCreditFor(c),
        isCore: true,
        coreOrder: c.coreOrder,
      },
    });
    cardIds[c.key] = card.id;
    allCards.push(c);
  }
  for (const [unitKey, cards] of Object.entries(cardsFile.units)) {
    for (const c of cards) {
      const card = await prisma.card.create({
        data: {
          key: c.key,
          labelEn: c.labelEn,
          labelMs: c.labelMs,
          imageUrl: imageUrlFor(c),
          imageCredit: imageCreditFor(c),
          unitId: unitIds[unitKey],
          folderId: c.folder ? folderIds[c.folder] : null,
        },
      });
      cardIds[c.key] = card.id;
      allCards.push(c);
    }
  }

  // 4. Voice packs: register every recording found on disk.
  const voiceFile = readJson<{
    packs: Array<{ key: string; language: string; name: string }>;
    promptTemplate: Record<string, string>;
    phrases: Record<string, Record<string, string>>;
  }>('voicePacks.json');
  let clipCount = 0;
  for (const pack of voiceFile.packs) {
    const phraseTexts = Object.fromEntries(Object.entries(voiceFile.phrases).map(([k, byLang]) => [k, byLang[pack.language]]));
    const vp = await prisma.voicePack.create({
      data: { ...pack, promptTemplate: voiceFile.promptTemplate[pack.language], phraseTexts: JSON.stringify(phraseTexts) },
    });
    for (const c of allCards) {
      for (const kind of ['word', 'prompt'] as const) {
        const url = findAudioFile(pack.key, `${kind}-${c.key}`);
        if (url) {
          await prisma.audioClip.create({ data: { voicePackId: vp.id, cardId: cardIds[c.key], kind, url } });
          clipCount++;
        }
      }
    }
    for (const phraseKey of Object.keys(voiceFile.phrases)) {
      const url = findAudioFile(pack.key, `phrase-${phraseKey}`);
      if (url) {
        await prisma.audioClip.create({ data: { voicePackId: vp.id, kind: 'phrase', phraseKey, url } });
        clipCount++;
      }
    }
  }

  // 5. Accounts.
  const users = readJson<{
    admins: Array<{ name: string; email: string; password: string }>;
    teachers: Array<{ name: string; email: string; password: string }>;
    students: StudentSeed[];
  }>('users.json');
  const staffIds: Record<string, string> = {};
  for (const [role, list] of [['ADMIN', users.admins], ['TEACHER', users.teachers]] as const) {
    for (const s of list) {
      const user = await prisma.user.create({
        data: {
          role,
          name: s.name,
          email: s.email,
          passwordHash: await bcrypt.hash(options.passwords ? (role === 'ADMIN' ? options.passwords.admin : options.passwords.teacher) : s.password, 10),
        },
      });
      staffIds[s.email] = user.id;
    }
  }
  const studentIds: Record<string, string> = {};
  for (const s of users.students) {
    const user = await prisma.user.create({
      data: {
        role: 'CHILD',
        name: s.name,
        avatarUrl: `/media/avatars/${s.avatar}`,
        avatarAnimal: s.animal,
        studentProfile: { create: { teacherId: staffIds[s.teacherEmail], ...s.settings } },
      },
    });
    studentIds[s.key] = user.id;
    for (const unitKey of s.units) {
      await prisma.unitAssignment.create({ data: { studentId: user.id, unitId: unitIds[unitKey] } });
    }
    for (const cardKey of s.boardCards) {
      await prisma.unlockedCard.create({ data: { studentId: user.id, cardId: cardIds[cardKey], source: 'teacher' } });
    }
  }

  // 6. Adam's earlier sessions (so the mastery rule can trigger in one demo).
  const history = readJson<{
    sessions: Array<{
      id: string;
      student: string;
      unit: string;
      daysAgo: number;
      attempts: Array<{ target: string; firstSelected: string; wrongTaps: number; responseMs: number }>;
    }>;
  }>('history.json');
  for (const s of history.sessions) {
    const startedAt = new Date(Date.now() - s.daysAgo * 24 * 60 * 60 * 1000);
    const firstTryCorrect = s.attempts.filter((a) => a.wrongTaps === 0).length;
    await prisma.learningSession.create({
      data: {
        id: s.id,
        studentId: studentIds[s.student],
        unitId: unitIds[s.unit],
        activityId: 'picture-matching',
        startedAt,
        endedAt: new Date(startedAt.getTime() + 3 * 60 * 1000),
        questionCount: s.attempts.length,
        firstTryCorrect,
        starsEarned: computeSessionStars(s.attempts.length, true),
        attempts: {
          create: s.attempts.map((a, i) => ({
            id: `${s.id.slice(0, -2)}${String(10 + i)}`,
            targetCardId: cardIds[a.target],
            firstSelectedCardId: cardIds[a.firstSelected],
            firstTryCorrect: a.wrongTaps === 0,
            wrongTaps: a.wrongTaps,
            hintLevel: Math.min(a.wrongTaps, 2),
            responseMs: a.responseMs,
            createdAt: new Date(startedAt.getTime() + (i + 1) * 20_000),
          })),
        },
      },
    });
  }

  // 7. Scripted plan for the Section 5 demo (only when DEMO_MODE=true).
  if (options.demoMode) {
    const demo = readJson<{ plans: Array<{ student: string; unit: string; questions: unknown[] }> }>('demoScript.json');
    for (const p of demo.plans) {
      await prisma.scriptedPlan.create({
        data: { studentId: studentIds[p.student], unitId: unitIds[p.unit], questions: JSON.stringify(p.questions) },
      });
    }
  }

  return { cards: allCards.length, clips: clipCount, students: users.students.length };
}
