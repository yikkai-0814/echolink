/**
 * Content Builder (Proposal Module 6): teachers add their own cards, units
 * and voice recordings.
 *
 * Modifiability evidence: a new card, unit or recording is a few database
 * rows plus files in media/uploads/. No source code changes, and the child's
 * tablet picks it up through the normal bundle (bundleService.ts):
 *   - a recording is an AudioClip in the "<language>-default" voice pack, so
 *     it replaces the text-to-speech fallback for that card
 *   - a card in a unit is practised once that unit is assigned
 *   - a card reaches a child's board via mastery approval or "add to board"
 *
 * Shared library rule: every teacher can see and use every card and unit.
 * Changing or deleting an EXISTING card, or its recordings, is limited to the
 * teacher who created it, or an admin (it changes the card for every child).
 * The five core cards keep their name, picture and place.
 *
 * A deleted card keeps its row, without a folder or a unit (a card in use always
 * has a folder). Old reports still show its word and picture, and answers
 * that a tablet saved offline are still accepted.
 */
import { randomBytes } from 'node:crypto';
import { prisma } from '../db';
import { HttpError } from '../middleware/errorHandler';
import { cardRecording } from './builtInAudio';
import { pictureUrl } from './builtInPictures';
import type { AuthUser } from '../models/roles';
import type { CreateCard, UpdateCard } from '../models/contentSchemas';
import { removeUpload, saveUpload, sniffMedia } from './mediaStore';

type Lang = 'en' | 'ms';
type ClipKind = 'word' | 'prompt';
type AudioSet = Record<Lang, Record<ClipKind, string | null>>;

/** "Orange juice!" -> "orange-juice" (used in card / unit keys). */
export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return slug || 'item';
}

/** Every category is a tab on the child's Talk page: more than this no longer fits beside the cards. */
export const MAX_FOLDERS = 8;

const withSuffix = (slug: string) => `${slug}-${randomBytes(3).toString('hex')}`;

/** Cards in use: the core row, and every card that is in a folder (a deleted card is in none). */
const IN_USE = { OR: [{ isCore: true }, { folderId: { not: null } }] };

const canEdit = (caller: AuthUser, createdById: string | null) => caller.role === 'ADMIN' || createdById === caller.id;

/** Everything the Content Builder and the student pages need to pick from. */
export async function getLibrary(caller: AuthUser) {
  const [folders, units, cards, packs] = await Promise.all([
    prisma.boardFolder.findMany({ include: { _count: { select: { cards: true } } }, orderBy: { sortOrder: 'asc' } }),
    prisma.unit.findMany({ orderBy: [{ sortOrder: 'asc' }, { nameEn: 'asc' }] }),
    prisma.card.findMany({
      where: IN_USE,
      include: { createdBy: { select: { id: true, name: true } }, _count: { select: { unlockedBy: true } } },
      orderBy: [{ isCore: 'desc' }, { coreOrder: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.voicePack.findMany({ where: { key: { in: ['en-default', 'ms-default'] } }, include: { clips: { where: { cardId: { not: null } } } } }),
  ]);

  const audio = new Map<string, AudioSet>();
  for (const pack of packs) {
    for (const clip of pack.clips) {
      if (clip.kind !== 'word' && clip.kind !== 'prompt') continue;
      const set = audio.get(clip.cardId!) ?? { en: { word: null, prompt: null }, ms: { word: null, prompt: null } };
      set[pack.language as Lang][clip.kind] = clip.url;
      audio.set(clip.cardId!, set);
    }
  }

  const recordings = (card: { id: string; key: string; createdById: string | null }, lang: Lang) => ({
    word: audio.get(card.id)?.[lang].word ?? cardRecording(`${lang}-default`, 'word', card),
    prompt: audio.get(card.id)?.[lang].prompt ?? cardRecording(`${lang}-default`, 'prompt', card),
  });

  return {
    folders: folders.map((f) => ({ id: f.id, key: f.key, nameEn: f.nameEn, nameMs: f.nameMs, cardCount: f._count.cards })),
    units: units.map((u) => ({ id: u.id, key: u.key, nameEn: u.nameEn, nameMs: u.nameMs })),
    cards: cards.map((c) => ({
      id: c.id,
      key: c.key,
      labelEn: c.labelEn,
      labelMs: c.labelMs,
      imageUrl: pictureUrl(c.imageUrl),
      // The stored credit is for the old picture.
      imageCredit: pictureUrl(c.imageUrl) === c.imageUrl ? c.imageCredit : null,
      unitId: c.unitId,
      folderId: c.folderId,
      isCore: c.isCore,
      createdBy: c.createdBy,
      /** On how many children's Talk boards it is. */
      boardCount: c._count.unlockedBy,
      canEdit: canEdit(caller, c.createdById),
      audio: { en: recordings(c, 'en'), ms: recordings(c, 'ms') },
    })),
  };
}

export async function createUnit(input: { nameEn: string; nameMs?: string }) {
  const clash = await prisma.unit.findFirst({ where: { nameEn: input.nameEn } });
  if (clash) throw new HttpError(409, `There is already a unit called "${input.nameEn}"`);
  const last = await prisma.unit.aggregate({ _max: { sortOrder: true } });
  return prisma.unit.create({
    data: {
      key: withSuffix(slugify(input.nameEn)),
      nameEn: input.nameEn,
      nameMs: input.nameMs ?? input.nameEn,
      sortOrder: (last._max.sortOrder ?? 0) + 1,
    },
  });
}

export async function createFolder(input: { nameEn: string; nameMs?: string }) {
  const folders = await prisma.boardFolder.findMany({ select: { nameEn: true, sortOrder: true } });
  if (folders.some((f) => f.nameEn.toLowerCase() === input.nameEn.toLowerCase())) throw new HttpError(409, `There is already a category called "${input.nameEn}"`);
  if (folders.length >= MAX_FOLDERS) throw new HttpError(409, `Talk can have up to ${MAX_FOLDERS} categories. Delete an empty one first.`);
  return prisma.boardFolder.create({
    data: {
      key: withSuffix(slugify(input.nameEn)),
      nameEn: input.nameEn,
      nameMs: input.nameMs ?? input.nameEn,
      // Always last, so the categories a child knows never move.
      sortOrder: Math.max(0, ...folders.map((f) => f.sortOrder)) + 1,
    },
  });
}

export async function deleteFolder(folderId: string) {
  // One statement, so a card added at the same moment is never left without its folder.
  const { count } = await prisma.boardFolder.deleteMany({ where: { id: folderId, cards: { none: {} } } });
  if (count > 0) return;
  if (await prisma.boardFolder.findUnique({ where: { id: folderId } })) {
    throw new HttpError(409, 'This category still has cards. Move them to another category, or delete them, first.');
  }
  throw new HttpError(404, 'Category not found');
}

async function voicePackFor(language: Lang) {
  const key = `${language}-default`;
  return (
    (await prisma.voicePack.findUnique({ where: { key } })) ??
    prisma.voicePack.create({ data: { key, language, name: language === 'ms' ? 'Bahasa Melayu' : 'English' } })
  );
}

/** Add or replace one recording for a card in the default voice pack of `language`. */
async function setClip(cardId: string, language: Lang, kind: ClipKind, url: string) {
  const pack = await voicePackFor(language);
  const existing = await prisma.audioClip.findFirst({ where: { voicePackId: pack.id, cardId, kind } });
  if (existing) {
    await prisma.audioClip.update({ where: { id: existing.id }, data: { url } });
    await removeUpload(existing.url);
  } else {
    await prisma.audioClip.create({ data: { voicePackId: pack.id, cardId, kind, url } });
  }
}

export interface CardFiles {
  image?: Express.Multer.File;
  wordAudio?: Express.Multer.File;
  promptAudio?: Express.Multer.File;
}

/** The folder and unit exist, and no other card has this name there. */
async function checkPlace(input: UpdateCard, cardId?: string) {
  const [folder, unit] = await Promise.all([
    prisma.boardFolder.findUnique({ where: { id: input.folderId } }),
    input.unitId ? prisma.unit.findUnique({ where: { id: input.unitId } }) : Promise.resolve(null),
  ]);
  if (!folder) throw new HttpError(400, 'Unknown category');
  if (input.unitId && !unit) throw new HttpError(400, 'Unknown unit');
  const clash = await prisma.card.findFirst({
    where: { labelEn: input.labelEn, unitId: input.unitId ?? null, isCore: false, folderId: { not: null }, ...(cardId && { id: { not: cardId } }) },
  });
  if (clash) throw new HttpError(409, `There is already a card called "${input.labelEn}" ${unit ? `in ${unit.nameEn}` : 'without a unit'}`);
}

/** A card this person may change; otherwise 404 or 403. */
async function editableCard(caller: AuthUser, cardId: string) {
  const card = await prisma.card.findFirst({ where: { id: cardId, ...IN_USE } });
  if (!card) throw new HttpError(404, 'Card not found');
  if (!canEdit(caller, card.createdById)) throw new HttpError(403, 'Only the teacher who made this card, or an admin, can change it');
  return card;
}

/** Change a card's names, category, unit and (optionally) its picture. Its id and every record stay. */
export async function updateCard(caller: AuthUser, cardId: string, input: UpdateCard, image: Express.Multer.File | undefined) {
  const card = await editableCard(caller, cardId);
  if (card.isCore) throw new HttpError(400, 'The five core cards always stay the same');
  await checkPlace(input, cardId);
  const imageUrl = image && (await saveUpload(image, 'image'));
  const updated = await prisma.card.update({
    where: { id: cardId },
    data: {
      labelEn: input.labelEn,
      labelMs: input.labelMs ?? null,
      folderId: input.folderId,
      unitId: input.unitId ?? null,
      ...(imageUrl && { imageUrl, imageCredit: `Photo uploaded by ${caller.name}` }),
    },
  });
  if (imageUrl) await removeUpload(card.imageUrl);
  return updated;
}

/** Take a card out of the library, Learn and every Talk board. Its row stays for the reports (see the top of this file). */
export async function deleteCard(caller: AuthUser, cardId: string) {
  const card = await editableCard(caller, cardId);
  if (card.isCore) throw new HttpError(400, 'The five core cards cannot be deleted');
  const clips = await prisma.audioClip.findMany({ where: { cardId }, select: { url: true } });
  await prisma.$transaction([
    prisma.card.update({ where: { id: cardId }, data: { folderId: null, unitId: null } }),
    prisma.unlockedCard.deleteMany({ where: { cardId } }),
    prisma.masterySuggestion.updateMany({ where: { cardId, status: 'PENDING' }, data: { status: 'REJECTED', decidedById: caller.id, decidedAt: new Date() } }),
    prisma.audioClip.deleteMany({ where: { cardId } }),
  ]);
  for (const { url } of clips) await removeUpload(url);
}

/** New card from a photo and (optionally) the teacher's recordings. */
export async function createCard(caller: AuthUser, input: CreateCard, files: CardFiles) {
  if (!files.image) throw new HttpError(400, 'Please add a picture');

  // Check everything BEFORE saving any file, so a bad request leaves nothing behind.
  await checkPlace(input);
  if (!sniffMedia(files.image.buffer, 'image')) throw new HttpError(400, 'Please choose a JPG, PNG or WebP picture');
  for (const f of [files.wordAudio, files.promptAudio]) {
    if (f && !sniffMedia(f.buffer, 'audio')) throw new HttpError(400, 'That recording could not be read');
  }

  const imageUrl = await saveUpload(files.image, 'image');
  const card = await prisma.card.create({
    data: {
      key: withSuffix(slugify(input.labelEn)),
      labelEn: input.labelEn,
      labelMs: input.labelMs ?? null,
      imageUrl,
      imageCredit: `Photo uploaded by ${caller.name}`,
      unitId: input.unitId ?? null,
      folderId: input.folderId,
      createdById: caller.id,
    },
  });
  if (files.wordAudio) await setClip(card.id, input.language, 'word', await saveUpload(files.wordAudio, 'audio'));
  if (files.promptAudio) await setClip(card.id, input.language, 'prompt', await saveUpload(files.promptAudio, 'audio'));
  return card;
}

/** Record (or re-record) the word or prompt of an existing card. */
export async function setCardAudio(caller: AuthUser, cardId: string, kind: ClipKind, language: Lang, file: Express.Multer.File | undefined) {
  if (!file) throw new HttpError(400, 'Please add a recording');
  const card = await editableCard(caller, cardId);
  await setClip(card.id, language, kind, await saveUpload(file, 'audio'));
  return { cardId, kind, language };
}
