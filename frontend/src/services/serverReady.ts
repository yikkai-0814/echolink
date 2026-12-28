/**
 * Is the server awake? The free host stops it after 15 minutes without
 * visitors, and the next visit takes up to a minute to start it. Asking
 * GET /api/health both wakes it and tells us when it is ready.
 */
import { ApiError } from './apiClient';

/** Show "Waking up" only when an answer takes longer than this, so a normal load never flashes it. */
export const SLOW_MS = 2500;
export const CHECK_TIMEOUT_MS = 10_000;
export const CHECK_EVERY_MS = 3000;
/** After this many checks (about a minute) ask less often: a host that blocks us must not get more requests. */
export const QUICK_CHECKS = 20;
export const CHECK_LATER_MS = 15_000;

/** No connection or server trouble (5xx), as opposed to a real answer such as 401 or 404. */
export const isConnectionProblem = (err: unknown) => !(err instanceof ApiError) || err.status >= 500;

/** One check. The host's own "starting" page is not our JSON, so it counts as not ready. */
export async function serverIsReady(signal?: AbortSignal): Promise<boolean> {
  const check = new AbortController();
  const stop = () => check.abort();
  const timer = setTimeout(stop, CHECK_TIMEOUT_MS);
  signal?.addEventListener('abort', stop);
  try {
    const res = await fetch('/api/health', { signal: check.signal, cache: 'no-store' });
    return res.ok && ((await res.json()) as { ok?: boolean }).ok === true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

/** Waits `ms`, or less when `signal` stops it. */
export function pause(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener('abort', done);
  });
}

/** Keeps asking until the server answers. Resolves false when `signal` stops it. */
export async function waitForServer(signal: AbortSignal): Promise<boolean> {
  for (let checks = 1; !signal.aborted; checks++) {
    if (await serverIsReady(signal)) return !signal.aborted;
    await pause(checks < QUICK_CHECKS ? CHECK_EVERY_MS : CHECK_LATER_MS, signal);
  }
  return false;
}
