import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from './apiClient';
import { CHECK_EVERY_MS, isConnectionProblem, serverIsReady, waitForServer } from './serverReady';

const answer = (body: string, status = 200) => new Response(body, { status });
const fetchMock = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
});

describe('waking the server', () => {
  it('is ready only for our own health answer, not the host\'s "starting" page', async () => {
    fetchMock.mockResolvedValueOnce(answer('{"ok":true}'));
    expect(await serverIsReady()).toBe(true);
    fetchMock.mockResolvedValueOnce(answer('<html>Starting</html>'));
    expect(await serverIsReady()).toBe(false);
    fetchMock.mockResolvedValueOnce(answer('{"ok":false}', 503));
    expect(await serverIsReady()).toBe(false);
  });

  it('keeps asking until the server answers', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('no connection')).mockResolvedValueOnce(answer('', 502)).mockResolvedValueOnce(answer('{"ok":true}'));
    const ready = waitForServer(new AbortController().signal);
    await vi.advanceTimersByTimeAsync(CHECK_EVERY_MS * 2);
    expect(await ready).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it('stops asking when the page is left', async () => {
    fetchMock.mockRejectedValue(new TypeError('no connection'));
    const stop = new AbortController();
    const ready = waitForServer(stop.signal);
    await vi.advanceTimersByTimeAsync(100);
    stop.abort();
    expect(await ready).toBe(false);
    await vi.advanceTimersByTimeAsync(CHECK_EVERY_MS * 5);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('knows a sleeping server from a real answer', () => {
    expect(isConnectionProblem(new TypeError('failed'))).toBe(true);
    expect(isConnectionProblem(new ApiError(502, ''))).toBe(true);
    expect(isConnectionProblem(new ApiError(404, ''))).toBe(false);
  });
});
