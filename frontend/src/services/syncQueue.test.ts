/**
 * Offline storage + sync queue (Fault Tolerance, Proposal Module 9).
 *
 * Runs the real recordWriter / offlineStore / syncManager against an
 * in-memory IndexedDB (fake-indexeddb) and a fake /api/sync that behaves
 * like the real one: upsert by record id, an answer whose session hasn't
 * arrived is "rejected", 401 for a refused token, 400 for an invalid record.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db, queueRecord, saveChildToken } from './offlineStore';
import { flushRecords, saveRecord } from './recordWriter';
import { PARK_AFTER_TRIES, getSyncStatus, rememberChildLogin, resetSyncManagerForTests, syncNow } from './syncManager';

// ------------------------------------------------------------ test doubles

const storage = new Map<string, string>();
vi.stubGlobal('localStorage', {
  getItem: (k: string) => storage.get(k) ?? null,
  setItem: (k: string, v: string) => void storage.set(k, v),
  removeItem: (k: string) => void storage.delete(k),
});
const loginAs = (id: string, token: string) =>
  storage.set('echolink.auth', JSON.stringify({ token, user: { id, role: 'CHILD', name: id } }));

type Rec = { id: string; type: string; payload: Record<string, unknown> };

/** A fake server with the same rules as backend/src/sync/syncService.ts. */
function fakeServer() {
  const rows = new Map<string, { token: string; record: Rec }>();
  const uploads: Array<{ token: string; ids: string[] }> = [];
  const revoked = new Set<string>();
  let mode: 'up' | 'down' | 'error500' | 'loseReply' = 'up';
  let inFlight = 0;
  let maxInFlight = 0;

  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => {
    if (mode === 'down') throw new TypeError('Failed to fetch');
    if (mode === 'error500') return json(500, { error: 'Something went wrong' });
    inFlight++;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((r) => setTimeout(r, 5));
    inFlight--;

    const token = (init.headers as Record<string, string>).Authorization.slice('Bearer '.length);
    if (revoked.has(token)) return json(401, { error: 'expired' });
    const { records } = JSON.parse(String(init.body)) as { records: Rec[] };
    uploads.push({ token, ids: records.map((r) => r.id) });
    if (records.some((r) => r.payload.invalid)) return json(400, { error: 'Invalid request' });

    const accepted: string[] = [];
    const rejected: Array<{ id: string; reason: string }> = [];
    for (const r of records) {
      if (r.type === 'attempt' && !rows.has(String(r.payload.sessionId))) rejected.push({ id: r.id, reason: 'session not uploaded yet' });
      else {
        rows.set(r.id, { token, record: r }); // upsert: same id = same row
        accepted.push(r.id);
      }
    }
    if (mode === 'loseReply') throw new TypeError('connection dropped after the server stored the batch');
    return json(200, { accepted, rejected });
  });

  return {
    fetchMock,
    rows,
    uploads,
    revoked,
    setMode: (m: typeof mode) => void (mode = m),
    get maxInFlight() {
      return maxInFlight;
    },
  };
}

let server: ReturnType<typeof fakeServer>;

const session = (id: string, extra: Record<string, unknown> = {}) => ({ id, type: 'session' as const, payload: { unitId: 'fruit', endedAt: null, ...extra } });
const attempt = (id: string, sessionId: string, extra: Record<string, unknown> = {}) => ({ id, type: 'attempt' as const, payload: { sessionId, ...extra } });
const sentence = (id: string) => ({ id, type: 'aac' as const, payload: { cardIds: ['i-want', 'water'], sentenceText: 'I want water' } });

const stateOf = async (id: string) => (await db.records.where('id').equals(id).first())?.state;

beforeEach(async () => {
  await Promise.all([db.records.clear(), db.bundles.clear(), db.tokens.clear()]);
  storage.clear();
  resetSyncManagerForTests();
  server = fakeServer();
  vi.stubGlobal('fetch', server.fetchMock);
  loginAs('adam', 'adam-token');
  await saveChildToken('adam', 'adam-token');
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => storage.get(k) ?? null,
    setItem: (k: string, v: string) => void storage.set(k, v),
    removeItem: (k: string) => void storage.delete(k),
  });
});

// ------------------------------------------------------------------ tests

describe('offline storage', () => {
  it('saves every answer and sentence on the tablet at once, even with no connection', async () => {
    server.setMode('down');
    saveRecord(session('s1'));
    saveRecord(attempt('a1', 's1'));
    saveRecord(sentence('e1'));
    await flushRecords();

    const rows = await db.records.orderBy('seq').toArray();
    expect(rows.map((r) => [r.id, r.state, r.studentId])).toEqual([
      ['s1', 'queued', 'adam'],
      ['a1', 'queued', 'adam'],
      ['e1', 'queued', 'adam'],
    ]);
    expect(server.rows.size).toBe(0);
    expect(getSyncStatus()).toMatchObject({ online: false, queued: 3 });
  });

  it('does not save records when no child is logged in', async () => {
    storage.clear();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    saveRecord(sentence('e1'));
    await flushRecords();
    expect(await db.records.count()).toBe(0);
    warn.mockRestore();
  });
});

describe('sync queue', () => {
  it('uploads everything in the order it happened once the connection returns, and marks it synced', async () => {
    server.setMode('down');
    saveRecord(session('s1'));
    saveRecord(attempt('a1', 's1'));
    saveRecord(attempt('a2', 's1'));
    saveRecord(sentence('e1'));
    await flushRecords();

    server.setMode('up');
    await syncNow();

    expect([...server.rows.keys()]).toEqual(['s1', 'a1', 'a2', 'e1']);
    expect(await db.records.where('state').equals('synced').count()).toBe(4);
    expect(getSyncStatus()).toMatchObject({ online: true, queued: 0, parked: 0 });
  });

  it('keeps everything queued while the server has an error (500), then uploads it', async () => {
    server.setMode('error500');
    saveRecord(sentence('e1'));
    await flushRecords();
    expect(await stateOf('e1')).toBe('queued');

    server.setMode('up');
    await syncNow();
    expect(await stateOf('e1')).toBe('synced');
  });

  it('a lost reply only causes a harmless second upload (the server stores the record once)', async () => {
    server.setMode('loseReply'); // stored on the server, but the tablet never hears back
    saveRecord(sentence('e1'));
    await flushRecords();
    expect(await stateOf('e1')).toBe('queued');

    server.setMode('up');
    await syncNow();
    expect(await stateOf('e1')).toBe('synced');
    expect(server.uploads.filter((u) => u.ids.includes('e1'))).toHaveLength(2);
    expect(server.rows.size).toBe(1);
  });

  it('retries an answer that reached the server before its session', async () => {
    await queueRecord('adam', attempt('a1', 's1')); // its session is not on the tablet yet
    await syncNow();
    const a1 = await db.records.where('id').equals('a1').first();
    expect(a1).toMatchObject({ state: 'queued', tries: 1, lastError: 'session not uploaded yet' });

    await queueRecord('adam', session('s1'));
    await syncNow();
    expect(await stateOf('a1')).toBe('synced');
    expect(await stateOf('s1')).toBe('synced');
  });

  it('saving a record again (session end) updates it in place and uploads the new version', async () => {
    saveRecord(session('s1'));
    await flushRecords();
    const before = await db.records.where('id').equals('s1').first();
    expect(before?.state).toBe('synced');

    saveRecord(session('s1', { endedAt: '2026-11-10T10:00:00Z' }));
    await flushRecords();
    const after = await db.records.where('id').equals('s1').first();
    expect(after?.seq).toBe(before?.seq); // same place in the order
    expect(after?.state).toBe('synced');
    expect(server.rows.get('s1')?.record.payload.endedAt).toBe('2026-11-10T10:00:00Z');
    expect(await db.records.count()).toBe(1);
  });

  it("uploads each child's records with that child's own token, even after they logged out", async () => {
    server.setMode('down');
    saveRecord(sentence('adam-1')); // Adam, offline
    await flushRecords();

    // Adam logs out, Siti logs in on the same tablet (still offline).
    loginAs('siti', 'siti-token');
    await saveChildToken('siti', 'siti-token');
    saveRecord(sentence('siti-1'));
    await flushRecords();

    server.setMode('up');
    await syncNow();
    expect(server.rows.get('adam-1')?.token).toBe('adam-token');
    expect(server.rows.get('siti-1')?.token).toBe('siti-token');
    // Adam's token is forgotten once his queue is empty; Siti (logged in) keeps hers.
    expect((await db.tokens.toArray()).map((t) => t.studentId)).toEqual(['siti']);
  });

  it('keeps the records when the token is refused (401) and uploads them after the next login', async () => {
    server.revoked.add('adam-token');
    saveRecord(sentence('e1'));
    await flushRecords();
    expect(await stateOf('e1')).toBe('queued');
    expect(getSyncStatus().needsLogin).toEqual(['adam']);

    await rememberChildLogin('adam', 'new-adam-token');
    await syncNow();
    expect(await stateOf('e1')).toBe('synced');
    expect(server.rows.get('e1')?.token).toBe('new-adam-token');
    expect(getSyncStatus().needsLogin).toEqual([]);
  });

  it('parks an invalid record (400) so it cannot block the others, and keeps it on the tablet', async () => {
    server.setMode('down');
    saveRecord(sentence('e1'));
    saveRecord({ id: 'bad', type: 'aac', payload: { invalid: true } });
    saveRecord(sentence('e2'));
    await flushRecords();

    server.setMode('up');
    await syncNow();
    expect(await stateOf('e1')).toBe('synced');
    expect(await stateOf('e2')).toBe('synced');
    expect(await stateOf('bad')).toBe('parked');
    expect(getSyncStatus()).toMatchObject({ queued: 0, parked: 1 });
  });

  it(`parks a record after ${PARK_AFTER_TRIES} refusals (no endless retries), without deleting it`, async () => {
    await queueRecord('adam', attempt('orphan', 'never-uploaded'));
    for (let i = 0; i < PARK_AFTER_TRIES; i++) await syncNow();
    const row = await db.records.where('id').equals('orphan').first();
    expect(row).toMatchObject({ state: 'parked', tries: PARK_AFTER_TRIES });
  });

  it('runs only one upload at a time, however often it is asked', async () => {
    for (let i = 0; i < 5; i++) await queueRecord('adam', sentence(`e${i}`));
    await Promise.all([syncNow(), syncNow(), syncNow(), flushRecords()]);
    expect(server.maxInFlight).toBe(1);
    expect(await db.records.where('state').equals('synced').count()).toBe(5);
  });
});
