/**
 * The child "bundle": everything one child's tablet needs, in one response.
 *
 * - profile / sensory settings
 * - assigned learning units with their cards
 * - cards from other units, as the "very different" picture in Learn level 1
 * - the core row, the unlocked board cards and the board folders
 * - the voice pack for the child's language (audio URLs + TTS fallback texts)
 * - a scripted session plan (only in DEMO_MODE)
 * - the child's own star total (Rewards; shown in the child's top bar)
 *
 * Labels and audio are already resolved for the child's language, so the
 * tablet doesn't need to know about voice packs. One payload is also what the
 * service worker caches for offline use (phase e).
 */
import { prisma } from '../db';
import { config } from '../config';
import { HttpError } from '../middleware/errorHandler';
import { builtInRecording, cardRecording } from './builtInAudio';
import { pictureUrl } from './builtInPictures';

export interface CardDto {
  id: string;
  key: string;
  label: string;
  imageUrl: string;
  folderId: string | null;
  isCore: boolean;
  coreOrder: number | null;
  /** Recording of the card's word ("apple"). null = use text-to-speech. */
  wordAudioUrl: string | null;
  /** Recording of the matching prompt ("Find the apple"). null = use TTS. */
  promptAudioUrl: string | null;
  /** Text for the prompt (TTS fallback, and shown to staff). */
  promptText: string;
}

type CardRow = {
  id: string;
  key: string;
  labelEn: string;
  labelMs: string | null;
  imageUrl: string;
  folderId: string | null;
  isCore: boolean;
  coreOrder: number | null;
  createdById: string | null;
};

export async function getChildBundle(studentId: string) {
  const profile = await prisma.studentProfile.findUnique({
    where: { userId: studentId },
    include: {
      user: { select: { id: true, name: true, avatarUrl: true, avatarAnimal: true } },
      assignments: { include: { unit: { include: { cards: { orderBy: { createdAt: 'asc' } } } } }, orderBy: { unit: { sortOrder: 'asc' } } },
      unlockedCards: { include: { card: true }, orderBy: { unlockedAt: 'asc' } },
    },
  });
  if (!profile) throw new HttpError(404, 'Student not found');

  const lang = profile.language === 'ms' ? 'ms' : 'en';
  const pack =
    (await prisma.voicePack.findUnique({ where: { key: `${lang}-default` }, include: { clips: true } })) ??
    (await prisma.voicePack.findFirst({ where: { language: lang }, include: { clips: true } }));

  const wordAudio = new Map<string, string>();
  const promptAudio = new Map<string, string>();
  const phraseAudio = new Map<string, string>();
  for (const clip of pack?.clips ?? []) {
    if (clip.kind === 'word' && clip.cardId) wordAudio.set(clip.cardId, clip.url);
    if (clip.kind === 'prompt' && clip.cardId) promptAudio.set(clip.cardId, clip.url);
    if (clip.kind === 'phrase' && clip.phraseKey) phraseAudio.set(clip.phraseKey, clip.url);
  }
  const packKey = pack?.key ?? `${lang}-default`;
  const template = pack?.promptTemplate ?? 'Find the {label}';

  const toDto = (c: CardRow): CardDto => {
    const label = lang === 'ms' ? (c.labelMs ?? c.labelEn) : c.labelEn;
    return {
      id: c.id,
      key: c.key,
      label,
      imageUrl: pictureUrl(c.imageUrl),
      folderId: c.folderId,
      isCore: c.isCore,
      coreOrder: c.coreOrder,
      wordAudioUrl: wordAudio.get(c.id) ?? cardRecording(packKey, 'word', c),
      promptAudioUrl: promptAudio.get(c.id) ?? cardRecording(packKey, 'prompt', c),
      promptText: template.replace('{label}', label),
    };
  };

  const phraseTexts = JSON.parse(pack?.phraseTexts ?? '{}') as Record<string, string>;
  const phrases = Object.fromEntries(
    Object.entries(phraseTexts).map(([key, text]) => [key, { text, audioUrl: phraseAudio.get(key) ?? builtInRecording(packKey, `phrase-${key}`) }]),
  );

  const assignedUnits = profile.assignments.map((a) => a.unitId);
  const [coreCards, folders, scriptedPlans, stars, contrastCards] = await Promise.all([
    prisma.card.findMany({ where: { isCore: true }, orderBy: { coreOrder: 'asc' } }),
    prisma.boardFolder.findMany({ orderBy: { sortOrder: 'asc' } }),
    config.demoMode
      ? prisma.scriptedPlan.findMany({ where: { studentId, consumedAt: null } })
      : Promise.resolve([]),
    // Same sum as the teacher sees (studentService.starTotals): only this child's sessions.
    prisma.learningSession.aggregate({ where: { studentId }, _sum: { starsEarned: true } }),
    // Built-in cards only: a teacher's own card can be a photo meant for one child.
    prisma.card.findMany({
      where: { isCore: false, createdById: null, AND: [{ unitId: { not: null } }, { unitId: { notIn: assignedUnits } }] },
      orderBy: { createdAt: 'asc' },
    }),
  ]);

  const { user, assignments, unlockedCards, userId: _u, teacherId: _t, ...settings } = profile;
  return {
    student: user,
    starTotal: stars._sum.starsEarned ?? 0,
    settings: { ...settings, language: lang },
    units: assignments.map(({ unit }) => ({
      id: unit.id,
      key: unit.key,
      name: lang === 'ms' ? unit.nameMs : unit.nameEn,
      cards: unit.cards.map(toDto),
    })),
    contrastCards: contrastCards.map(toDto),
    coreCards: coreCards.map(toDto),
    boardCards: unlockedCards.map((u) => toDto(u.card)),
    folders: folders.map((f) => ({ id: f.id, key: f.key, name: lang === 'ms' ? f.nameMs : f.nameEn })),
    phrases,
    scriptedPlans: scriptedPlans.map((p) => ({ id: p.id, unitId: p.unitId, questions: JSON.parse(p.questions) })),
  };
}
