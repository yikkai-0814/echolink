/**
 * The tablet's own database (IndexedDB, via Dexie.js). Fault Tolerance &
 * Availability, Proposal Module 9: "saves every answer and every sentence to
 * the tablet immediately".
 *
 * Tables
 * - records  every learning record (session, answer) and AAC sentence, in the
 *            order it happened. A record stays here with state "queued" until
 *            the server confirms it, then becomes "synced". This table IS the
 *            sync queue (syncManager.ts uploads the queued rows).
 * - bundles  the last child bundle downloaded per child, so the app opens
 *            and works with no connection (bundle = profile, units, board).
 * - tokens   the login token of each child who still has queued records, so
 *            their records can be uploaded even after they log out on a
 *            shared classroom tablet. Deleted once their queue is empty.
 *
 * Why IndexedDB and not localStorage: it is transactional, much larger, and
 * survives reloads and restarts; the browser is also asked not to evict it
 * (navigator.storage.persist() in pwa.ts).
 */
import Dexie, { type Table } from 'dexie';
import type { ChildBundle } from './childBundle';

/** session + attempt: Learning Engine. aac: one spoken sentence from the board. */
export type RecordType = 'session' | 'attempt' | 'aac';

/**
 * queued = not on the server yet (the sync queue)
 * synced = the server confirmed it
 * parked = refused too often (or invalid); kept on the tablet, no longer retried
 */
export type RecordState = 'queued' | 'synced' | 'parked';

export interface StoredRecord {
  /** Auto-increment: the upload order. A session is always before its answers. */
  seq?: number;
  /** Generated on the tablet (UUID). Same id = same row on the server (idempotent sync). */
  id: string;
  studentId: string;
  type: RecordType;
  payload: Record<string, unknown>;
  savedAt: number;
  state: RecordState;
  syncedAt: number | null;
  /** Upload attempts the server answered with "rejected". */
  tries: number;
  lastError: string | null;
}

export interface CachedBundle {
  studentId: string;
  bundle: ChildBundle;
  savedAt: number;
}

export interface ChildToken {
  studentId: string;
  token: string;
  savedAt: number;
}

class EchoLinkDb extends Dexie {
  records!: Table<StoredRecord, number>;
  bundles!: Table<CachedBundle, string>;
  tokens!: Table<ChildToken, string>;

  constructor() {
    super('echolink');
    this.version(1).stores({
      // ++seq = auto-increment primary key; &id = unique index;
      // [studentId+state] = "this child's queued records", in seq order.
      records: '++seq, &id, state, [studentId+state]',
      bundles: 'studentId',
      tokens: 'studentId',
    });
  }
}

export const db = new EchoLinkDb();

/**
 * Store a record on the tablet and put it in the sync queue.
 *
 * Saving the same id again (e.g. a session record first saved when it
 * starts, then again with its end time) updates the row IN PLACE: it keeps
 * its place in the upload order and is queued again.
 */
export async function queueRecord(studentId: string, record: { id: string; type: RecordType; payload: Record<string, unknown> }) {
  await db.transaction('rw', db.records, async () => {
    const existing = await db.records.where('id').equals(record.id).first();
    const fields = { payload: record.payload, savedAt: Date.now(), state: 'queued' as const, tries: 0, lastError: null, syncedAt: null };
    if (existing) await db.records.update(existing.seq!, fields);
    else await db.records.add({ id: record.id, studentId, type: record.type, ...fields });
  });
}

export const countByState = (state: RecordState) => db.records.where('state').equals(state).count();

export async function saveBundle(studentId: string, bundle: ChildBundle) {
  await db.bundles.put({ studentId, bundle, savedAt: Date.now() });
}

export async function loadBundle(studentId: string): Promise<ChildBundle | null> {
  return (await db.bundles.get(studentId))?.bundle ?? null;
}

export async function saveChildToken(studentId: string, token: string) {
  await db.tokens.put({ studentId, token, savedAt: Date.now() });
}
