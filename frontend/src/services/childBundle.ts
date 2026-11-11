/**
 * Types and loader for the child "bundle" (GET /api/me/bundle): everything
 * one child's tablet needs, already resolved for the child's language.
 *
 * Offline: every bundle downloaded is also stored on the tablet
 * (offlineStore.ts). When there is no connection, the last stored bundle of
 * the logged-in child is used, so Learn and Talk keep working.
 */
import { api, ApiError } from './apiClient';
import { authStorage } from './authStorage';
import { loadBundle, saveBundle } from './offlineStore';

export interface CardData {
  id: string;
  key: string;
  label: string;
  imageUrl: string;
  folderId: string | null;
  isCore: boolean;
  coreOrder: number | null;
  wordAudioUrl: string | null;
  promptAudioUrl: string | null;
  promptText: string;
}

export interface ChildSettings {
  volume: number;
  maxVolume: number;
  animationsOn: boolean;
  matchingChoices: number;
  boardGrid: '2x2' | '2x3' | '3x3';
  labelsOn: boolean;
  /** Calm hills and clouds on the home screen. Missing in bundles stored before it existed = on. */
  backgroundPictures?: boolean;
  language: 'en' | 'ms';
  masteryThreshold: number;
}

export interface UnitData {
  id: string;
  key: string;
  name: string;
  cards: CardData[];
}

export interface Phrase {
  text: string;
  audioUrl: string | null;
}

export interface ScriptedQuestion {
  targetKey: string;
  choiceKeys: string[];
}

export interface ChildBundle {
  student: { id: string; name: string; avatarUrl: string | null; avatarAnimal?: string | null };
  /** The child's own star total (Rewards). Missing in bundles stored on the tablet before phase (f). */
  starTotal?: number;
  settings: ChildSettings;
  units: UnitData[];
  coreCards: CardData[];
  boardCards: CardData[];
  folders: Array<{ id: string; key: string; name: string }>;
  phrases: Record<string, Phrase>;
  scriptedPlans: Array<{ id: string; unitId: string; questions: ScriptedQuestion[] }>;
}

/**
 * Should we fall back to the stored bundle? Yes for "no connection" (fetch
 * throws a TypeError) and server trouble (5xx, e.g. the API is down behind
 * the proxy). No for a real answer like 401/403/404: then the child must not
 * keep using old data.
 */
export const isConnectionProblem = (err: unknown) => !(err instanceof ApiError) || err.status >= 500;

export async function fetchChildBundle(): Promise<ChildBundle> {
  const studentId = authStorage.load()?.user.id;
  try {
    const bundle = await api.get<ChildBundle>('/me/bundle');
    if (studentId) await saveBundle(studentId, bundle).catch((e) => console.warn('[offline] bundle not stored', e));
    return bundle;
  } catch (err) {
    if (!studentId || !isConnectionProblem(err)) throw err;
    const stored = await loadBundle(studentId).catch(() => null);
    if (!stored) throw err;
    return stored;
  }
}

/** Every picture and recording a bundle refers to (for the offline media cache). */
export function bundleMediaUrls(b: ChildBundle): string[] {
  const cards = [...b.coreCards, ...b.boardCards, ...b.units.flatMap((u) => u.cards)];
  const urls = [
    b.student.avatarUrl,
    ...cards.flatMap((c) => [c.imageUrl, c.wordAudioUrl, c.promptAudioUrl]),
    ...Object.values(b.phrases).map((p) => p.audioUrl),
  ];
  return [...new Set(urls.filter((u): u is string => !!u))];
}
