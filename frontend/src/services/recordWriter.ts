/**
 * The ONE place learning and communication records are written.
 *
 * Phase (b): records are uploaded straight to POST /api/sync, one batch after
 * another (a promise chain keeps them in order, so a session always arrives
 * before its answers).
 * Phase (e) replaces the body of saveRecord() with "write to IndexedDB + add
 * to the sync queue". Callers don't change: that is the point of this seam.
 */
import { api } from './apiClient';

/** session + attempt: Learning Engine. aac: one spoken sentence from the board. */
export type RecordType = 'session' | 'attempt' | 'aac';

export interface OutgoingRecord {
  id: string;
  type: RecordType;
  payload: Record<string, unknown>;
}

let chain: Promise<unknown> = Promise.resolve();

export function saveRecord(record: OutgoingRecord): void {
  chain = chain
    .then(() => api.post('/sync', { records: [record] }))
    .catch((err) => console.warn('[records] upload failed (phase e adds offline retry):', err));
}

/** Resolves when everything saved so far has been sent. */
export function flushRecords(): Promise<unknown> {
  return chain;
}
