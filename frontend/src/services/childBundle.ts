/**
 * Types and loader for the child "bundle" (GET /api/me/bundle): everything
 * one child's tablet needs, already resolved for the child's language.
 *
 * Offline: every bundle downloaded is also stored on the tablet
 * (offlineStore.ts). When there is no connection, the last stored bundle of
 * the logged-in child is used, so Learn and Talk keep working.
 */
import { ApiError, api } from './apiClient';
import { authStorage } from './authStorage';
import { loadBundle, saveBundle } from './offlineStore';
import { noteConnection } from './syncManager';
import { rememberChild } from './tabletChildren';
import { numberSoundUrls } from '../features/learning/activities/numbers/numberSounds';
import { isConnectionProblem } from './serverReady';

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

/** When the word is shown in Learn (profile setting). */
export type ShowWord = 'after' | 'always' | 'never';

export interface ChildSettings {
  volume: number;
  maxVolume: number;
  animationsOn: boolean;
  /** Pictures to choose from in Learn: 2, 3 or 4; 0 = automatic (follows the level). */
  matchingChoices: number;
  /** Missing in bundles stored before it existed = 'after'. */
  showWord?: ShowWord;
  boardGrid: '2x2' | '2x3' | '3x3';
  /** Set by the teacher only. Missing in bundles stored before levels existed. */
  learnLevel?: number;
  numbersLevel?: number;
  /** Names under the pictures in Talk. */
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
  /** Cards from units the child does not have: the other picture at Learn level 1, sometimes the one asked for. */
  contrastCards?: CardData[];
  coreCards: CardData[];
  boardCards: CardData[];
  folders: Array<{ id: string; key: string; name: string }>;
  phrases: Record<string, Phrase>;
  scriptedPlans: Array<{ id: string; unitId: string; questions: ScriptedQuestion[] }>;
}

/** Wait this long for the server before using the copy stored on the tablet. */
export const STORED_AFTER_MS = 1500;

/**
 * The child's bundle from the server, or the copy stored on the tablet:
 * - no connection or server trouble (5xx): the stored copy
 * - no answer after STORED_AFTER_MS (the server may be waking up): the stored
 *   copy now; the real answer goes to `onLate` when it arrives
 * - a real answer like 401/403/404: an error, so old data is not used
 */
export async function fetchChildBundle(onLate?: (b: ChildBundle) => void): Promise<ChildBundle> {
  const auth = authStorage.load();
  const studentId = auth?.user.id;
  const stored = () => (studentId ? loadBundle(studentId).catch(() => null) : Promise.resolve(null));
  const fresh = api.get<ChildBundle>('/me/bundle').then(async (bundle) => {
    if (auth && studentId) {
      await saveBundle(studentId, bundle).then(
        () => rememberChild(auth, bundle.student), // from now on this child can also log in offline
        (e) => console.warn('[offline] bundle not stored', e),
      );
    }
    return bundle;
  });
  fresh.then(
    () => noteConnection(true),
    (err) => noteConnection(err instanceof ApiError), // an error answer is still a connection
  );
  try {
    let timer: ReturnType<typeof setTimeout>;
    const slow = new Promise<null>((resolve) => (timer = setTimeout(resolve, STORED_AFTER_MS, null)));
    const first = await Promise.race([fresh, slow]).finally(() => clearTimeout(timer));
    if (first) return first;
    const copy = await stored();
    if (!copy) return await fresh;
    fresh.then(onLate, () => {}); // a failure changes nothing: the stored copy is in use
    return copy;
  } catch (err) {
    if (!isConnectionProblem(err)) throw err;
    const copy = await stored();
    if (!copy) throw err;
    return copy;
  }
}

/** Every picture and recording a bundle refers to (for the offline media cache). */
export function bundleMediaUrls(b: ChildBundle): string[] {
  const cards = [...b.coreCards, ...b.boardCards, ...b.units.flatMap((u) => u.cards), ...(b.contrastCards ?? [])];
  const urls = [
    b.student.avatarUrl,
    ...cards.flatMap((c) => [c.imageUrl, c.wordAudioUrl, c.promptAudioUrl]),
    ...Object.values(b.phrases).map((p) => p.audioUrl),
    ...numberSoundUrls(b.settings.language, b.settings.numbersLevel ?? 1),
  ];
  return [...new Set(urls.filter((u): u is string => !!u))];
}
