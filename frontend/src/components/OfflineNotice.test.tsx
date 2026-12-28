// @vitest-environment jsdom
/** "Offline mode" is shown while there is no connection, then "Back online" for a moment. */
import 'fake-indexeddb/auto';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { getSyncStatus, noteConnection, resetSyncManagerForTests, syncNow } from '../services/syncManager';
import { OfflineBanner, OfflineChip } from './OfflineNotice';
import { BACK_MS, connectionText } from './connectionText';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let box: HTMLDivElement;
let root: Root;
beforeEach(() => {
  vi.useFakeTimers();
  resetSyncManagerForTests();
  box = document.createElement('div');
  root = createRoot(box);
});
afterEach(() => {
  act(() => root.unmount());
  vi.useRealTimers();
});

it('says that the work is saved here and sent later, then that the connection is back', () => {
  act(() => root.render(<OfflineBanner />));
  expect(box.textContent).toBe(''); // connected: nothing to see

  act(() => noteConnection(false));
  expect(box.textContent).toContain('Offline mode');
  expect(box.textContent).toContain('saved on this tablet');
  expect(box.textContent).toContain('sent when the internet is back');

  act(() => noteConnection(true));
  expect(box.textContent).toContain('Back online');
  act(() => void vi.advanceTimersByTime(BACK_MS));
  expect(box.textContent).toBe('');
});

it('shows on a screen that is opened while already offline', () => {
  noteConnection(false);
  act(() => root.render(<OfflineChip />));
  expect(box.querySelector('[role=status]')?.getAttribute('aria-label')).toContain('Offline mode');
});

it('says "sent" only when nothing is waiting', () => {
  expect(connectionText('back', 2).detail).toContain('Sending');
  expect(connectionText('back', 0).detail).toContain('has been sent');
});

it('is online again only when the server answers, also with nothing to send', async () => {
  vi.useRealTimers(); // IndexedDB needs them
  noteConnection(false);
  vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('no connection'))));
  await syncNow();
  expect(getSyncStatus().online).toBe(false);
  vi.stubGlobal('fetch', vi.fn(async () => new Response('{"ok":true}')));
  await syncNow();
  expect(getSyncStatus().online).toBe(true);
  vi.unstubAllGlobals();
});
