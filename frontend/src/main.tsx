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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  </StrictMode>,
);
