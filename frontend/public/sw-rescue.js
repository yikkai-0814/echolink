/*
 * Part of the service worker (vite.config.ts, importScripts).
 *
 * Versions up to 28 Dec 2026 did not keep the staff charts file. After an update
 * they asked the server for a file that was gone, so the dashboard could not
 * open, and the update that repairs it kept waiting. When such a version is found,
 * the new one takes over at once instead of waiting, and open staff pages are
 * loaded again (their other pages belong to the old version, so they are gone).
 * A child's page is never reloaded: the session goes on, the next visit is new.
 */
const oldVersion = (async () => {
  const names = (await caches.keys()).filter((n) => n.includes('precache'));
  const files = (await Promise.all(names.map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url)))).flat();
  return files.length > 0 && !files.some((url) => url.includes('/assets/charts-'));
})();
self.addEventListener('install', (event) => event.waitUntil(oldVersion.then((old) => (old ? self.skipWaiting() : undefined))));
self.addEventListener('activate', (event) =>
  event.waitUntil(
    oldVersion.then(async (old) => {
      if (!old) return;
      await self.clients.claim();
      const pages = await self.clients.matchAll({ type: 'window' });
      // Not awaited: the page can only load once this worker is active.
      for (const page of pages) if (/^\/(teacher|admin)/.test(new URL(page.url).pathname)) void page.navigate(page.url).catch(() => {});
    }),
  ),
);
