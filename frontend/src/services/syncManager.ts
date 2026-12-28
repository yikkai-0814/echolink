/**
 * Sync manager: uploads the tablet's queued records (offlineStore.ts) to
 * POST /api/sync when there is a connection. Fault Tolerance & Availability,
 * Proposal Module 9: "queues records while offline and uploads them
 * automatically when the connection returns".
 *
 * Rules
 * - Nothing is deleted because of a failed upload. A record leaves the queue
 *   only when the server lists it as "accepted".
 * - Upload order = save order (seq), in batches of 100, per child, each with
 *   that child's own token (the server takes the student id from the token).
 * - Re-sending is safe: the server upserts by record id (idempotent), so a
 *   reply lost on the way back only causes a harmless second upload.
 * - "rejected" records (e.g. an answer whose session hasn't arrived yet) stay
 *   queued and are retried. After 20 refusals, or if the server says the
 *   record itself is invalid (400), the record is "parked": kept on the
 *   tablet and shown in the status, but no longer retried.
 * - No connection / server error: try again after 5 s, 10 s, 20 s ... up to
 *   60 s, and at once when the browser reports it is back online, when the
 *   app comes to the front, or when a new record is saved.
 * - Token refused (401: expired or account deactivated): that child's
 *   records wait until they log in again. They are not dropped.
 * - Only one upload round runs at a time.
 */
import { authStorage } from './authStorage';
import { db, saveChildToken, type StoredRecord } from './offlineStore';
import { serverIsReady } from './serverReady';

export const SYNC_BATCH = 100;
export const PARK_AFTER_TRIES = 20;
export const RETRY_MIN_MS = 5_000;
export const RETRY_MAX_MS = 60_000;
/** Synced records are kept on the tablet this long (local history), then removed. */
export const KEEP_SYNCED_MS = 14 * 24 * 60 * 60 * 1000;

export interface SyncStatus {
  online: boolean;
  syncing: boolean;
  /** Records saved on the tablet but not on the server yet. */
  queued: number;
  /** Records the server refused; kept on the tablet, not retried. */
  parked: number;
  /** Children whose records wait for them to log in again. */
  needsLogin: string[];
  lastSyncedAt: number | null;
  lastError: string | null;
}

/** done = nothing left to try now; retry = some records were refused, try again later; offline = no connection / server error. */
type RoundResult = 'done' | 'retry' | 'offline';

let status: SyncStatus = { online: true, syncing: false, queued: 0, parked: 0, needsLogin: [], lastSyncedAt: null, lastError: null };
const listeners = new Set<() => void>();
let running: Promise<void> | null = null;
let again = false;
let started = false;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let retryDelay = RETRY_MIN_MS;
const needsLogin = new Set<string>();

function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, ...patch };
  listeners.forEach((l) => l());
}

export const getSyncStatus = () => status;
export function subscribeSyncStatus(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

async function refreshCounts() {
  const [queued, parked] = await Promise.all([db.records.where('state').equals('queued').count(), db.records.where('state').equals('parked').count()]);
  setStatus({ queued, parked, needsLogin: [...needsLogin] });
}

const browserOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

/** Upload everything that is queued. Resolves when this round (and any requested meanwhile) is over. */
export function syncNow(): Promise<void> {
  if (running) {
    again = true; // a record arrived during the round: do one more
    return running;
  }
  running = (async () => {
    setStatus({ syncing: true });
    let result: RoundResult;
    do {
      again = false;
      result = await syncRound();
    } while (again && result === 'done');
    scheduleRetry(result);
  })()
    .catch((err) => {
      // e.g. IndexedDB unavailable: report it, keep the app running.
      setStatus({ lastError: String(err) });
    })
    .finally(async () => {
      running = null;
      await refreshCounts().catch(() => {});
      setStatus({ syncing: false });
    });
  return running;
}

async function syncRound(): Promise<RoundResult> {
  if (browserOffline()) {
    setStatus({ online: false });
    return 'offline';
  }
  const queued = await db.records.where('state').equals('queued').toArray();
  const students = [...new Set(queued.map((r) => r.studentId))];

  let round: RoundResult = 'done';
  for (const studentId of students) {
    const result = await syncStudent(studentId);
    if (result === 'offline') return 'offline';
    if (result === 'retry') round = 'retry';
  }
  await cleanUp();
  // Nothing was sent, so nothing told us yet that the connection is back: ask.
  if (!status.online) {
    if (!(await serverIsReady())) return 'offline';
    setStatus({ online: true });
  }
  return round;
}

async function syncStudent(studentId: string): Promise<RoundResult> {
  const token = (await db.tokens.get(studentId))?.token;
  if (!token) {
    needsLogin.add(studentId);
    return 'done';
  }
  let batchSize = SYNC_BATCH;

  for (;;) {
    const batch = await db.records.where('[studentId+state]').equals([studentId, 'queued']).limit(batchSize).toArray();
    if (batch.length === 0) return 'done';

    let res: Response;
    try {
      res = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ records: batch.map(({ id, type, payload }) => ({ id, type, payload })) }),
      });
    } catch {
      setStatus({ online: false, lastError: 'No connection' });
      return 'offline';
    }
    setStatus({ online: true });

    if (res.status === 401) {
      // Token expired or account deactivated: keep the records for the next login.
      needsLogin.add(studentId);
      return 'done';
    }
    if (res.status === 400) {
      // The batch failed validation. Find the bad record by sending one at a
      // time; a single invalid record is parked so it can't block the rest.
      if (batch.length > 1) {
        batchSize = 1;
        continue;
      }
      await park(batch[0], `invalid: ${await errorText(res)}`);
      continue;
    }
    if (!res.ok) {
      setStatus({ lastError: `Server error ${res.status}` });
      return 'offline'; // 5xx etc.: retry later, like a lost connection
    }

    needsLogin.delete(studentId);
    const body = (await res.json()) as { accepted: string[]; rejected: Array<{ id: string; reason: string }> };
    const accepted = await markSynced(batch, body.accepted);
    await markRejected(batch, body.rejected);
    setStatus({ lastSyncedAt: Date.now(), lastError: null });

    // Nothing accepted (only "not yet" answers): try again in a later round
    // instead of asking again straight away.
    if (accepted === 0) return body.rejected.length > 0 ? 'retry' : 'done';
  }
}

async function errorText(res: Response) {
  try {
    return ((await res.json()) as { error?: string }).error ?? String(res.status);
  } catch {
    return String(res.status);
  }
}

async function markSynced(batch: StoredRecord[], acceptedIds: string[]) {
  const ok = new Set(acceptedIds);
  const now = Date.now();
  const rows = batch.filter((r) => ok.has(r.id));
  await db.transaction('rw', db.records, async () => {
    for (const r of rows) {
      // Only if it wasn't saved again meanwhile (then the new version must still go up).
      const current = await db.records.get(r.seq!);
      if (current && current.savedAt === r.savedAt) await db.records.update(r.seq!, { state: 'synced', syncedAt: now, lastError: null });
    }
  });
  return rows.length;
}

async function markRejected(batch: StoredRecord[], rejected: Array<{ id: string; reason: string }>) {
  const bySeq = new Map(batch.map((r) => [r.id, r]));
  await db.transaction('rw', db.records, async () => {
    for (const { id, reason } of rejected) {
      const r = bySeq.get(id);
      if (!r) continue;
      const tries = r.tries + 1;
      await db.records.update(r.seq!, { tries, lastError: reason, state: tries >= PARK_AFTER_TRIES ? 'parked' : 'queued' });
    }
  });
}

async function park(r: StoredRecord, reason: string) {
  await db.records.update(r.seq!, { state: 'parked', lastError: reason });
}

/**
 * - Forget a child's token once all their records are uploaded (unless they
 *   are the one logged in now).
 * - Drop synced records older than KEEP_SYNCED_MS (the server has them).
 */
async function cleanUp() {
  const current = authStorage.load()?.user.id;
  const tokens = await db.tokens.toArray();
  for (const t of tokens) {
    if (t.studentId === current) continue;
    const left = await db.records.where('[studentId+state]').equals([t.studentId, 'queued']).count();
    if (left === 0) await db.tokens.delete(t.studentId);
  }
  const cutoff = Date.now() - KEEP_SYNCED_MS;
  await db.records
    .where('state')
    .equals('synced')
    .filter((r) => (r.syncedAt ?? 0) < cutoff)
    .delete();
}

function scheduleRetry(result: RoundResult) {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = null;
  if (result === 'done') {
    retryDelay = RETRY_MIN_MS;
    return;
  }
  if (!started) return; // tests (and staff screens) don't run the background loop
  retryTimer = setTimeout(() => {
    retryTimer = null;
    void syncNow();
  }, retryDelay);
  retryDelay = Math.min(retryDelay * 2, RETRY_MAX_MS);
}

/**
 * Another request (login list, child's data) found out whether there is a
 * connection. Wi-Fi without internet gives no browser event, so this is how
 * the screens know. While offline, the sync loop keeps asking.
 */
export function noteConnection(online: boolean) {
  if (online !== status.online) setStatus({ online });
  if (!online && !running && !retryTimer) scheduleRetry('offline');
}

/** A child logged in on this tablet: remember their token for uploads, then upload. */
export async function rememberChildLogin(studentId: string, token: string) {
  await saveChildToken(studentId, token);
  needsLogin.delete(studentId);
  void syncNow();
}

/** Start the background loop once, at app start (main.tsx). */
export function startSyncManager() {
  if (started) return;
  started = true;
  setStatus({ online: !browserOffline() });

  const auth = authStorage.load();
  if (auth?.user.role === 'CHILD') void saveChildToken(auth.user.id, auth.token);

  window.addEventListener('online', () => {
    retryDelay = RETRY_MIN_MS;
    void syncNow(); // says "online" once the server has really answered
  });
  window.addEventListener('offline', () => setStatus({ online: false }));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow();
  });
  void syncNow();
}

/** Test helper: forget in-memory state between tests. */
export function resetSyncManagerForTests() {
  needsLogin.clear();
  retryDelay = RETRY_MIN_MS;
  status = { online: true, syncing: false, queued: 0, parked: 0, needsLogin: [], lastSyncedAt: null, lastError: null };
}
