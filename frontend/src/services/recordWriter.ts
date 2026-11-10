/**
 * The ONE place learning and communication records are written.
 *
 *   saveRecord()  ->  IndexedDB (offlineStore.ts, at once)  ->  sync queue
 *                 ->  syncManager.ts uploads it when there is a connection
 *
 * Phase (b) sent records straight to the server; phase (e) put the offline
 * store behind the same two functions, so the Learning Engine and the board
 * did not change (this seam was planned for that).
 *
 * saveRecord() returns immediately: the tap's feedback (sound, animation)
 * never waits for storage or the network (Performance).
 */
import { authStorage } from './authStorage';
import { queueRecord, type RecordType } from './offlineStore';
import { syncNow } from './syncManager';

export type { RecordType };

export interface OutgoingRecord {
  id: string;
  type: RecordType;
  payload: Record<string, unknown>;
}

/** Writes happen one after another, so the queue keeps the order things happened in. */
let writes: Promise<unknown> = Promise.resolve();

export function saveRecord(record: OutgoingRecord): void {
  const user = authStorage.load()?.user;
  if (user?.role !== 'CHILD') {
    console.warn('[records] not saved: no child is logged in', record.type);
    return;
  }
  writes = writes
    .then(() => queueRecord(user.id, record))
    .then(() => void syncNow())
    .catch((err) => console.error('[records] could not save on this tablet', err));
}

/**
 * Resolves when everything saved so far is stored on the tablet and one
 * upload attempt has finished (it does not fail when offline: the records
 * simply stay queued).
 */
export async function flushRecords(): Promise<void> {
  await writes;
  await syncNow();
}
