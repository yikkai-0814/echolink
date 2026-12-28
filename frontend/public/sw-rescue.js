/*
 * Part of the service worker (vite.config.ts, importScripts).
 *
 * Versions up to 28 Dec 2026 did not keep the staff charts file. After an update
 * they asked the server for a file that was gone, so the dashboard could not
 * open, and the update that repairs it kept waiting. When such a version is found,
 * the new one takes over at once instead of waiting; the next reload shows it.
 * An open page is not reloaded, so a child's session goes on.
 */
const oldVersion = (async () => {
  const names = (await caches.keys()).filter((n) => n.includes('precache'));
  const files = (await Promise.all(names.map(async (n) => (await (await caches.open(n)).keys()).map((r) => r.url)))).flat();
  return files.length > 0 && !files.some((url) => url.includes('/assets/charts-'));
})();
self.addEventListener('install', (event) => event.waitUntil(oldVersion.then((old) => (old ? self.skipWaiting() : undefined))));
