import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
// Self-hosted fonts (offline, no font CDN): Nunito for child screens, Inter for the staff portal.
import '@fontsource-variable/nunito';
import '@fontsource-variable/inter';
import './components/theme.css';
import { AuthProvider } from './app/AuthProvider';
import { router } from './app/router';
import { startSyncManager } from './services/syncManager';
import { startPwa } from './services/pwa';

// Offline support (Fault Tolerance): upload queued records whenever there is
// a connection, and install the service worker (built app only).
startSyncManager();
startPwa();

// No layout shift from fonts: wait (at most 1 s) until the page's font is
// ready before the first render, so text never reflows when it swaps in.
// From the service worker cache this takes a few milliseconds.
const staffPage = /^\/(teacher|admin|staff)/.test(location.pathname);
const fontsReady = Promise.race([
  Promise.all([document.fonts?.load('800 1em "Nunito Variable"'), staffPage ? document.fonts?.load('400 1em "Inter Variable"') : null]),
  new Promise((resolve) => setTimeout(resolve, 1000)),
]).catch(() => undefined);

void fontsReady.then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </StrictMode>,
  ),
);
