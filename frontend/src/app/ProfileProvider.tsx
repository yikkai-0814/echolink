/**
 * Loads the child's bundle once for all child screens and applies the
 * Student Profile & Sensory Settings (Proposal Module 5) app-wide:
 *   - animations off  -> <html data-animations="off"> (see theme.css)
 *   - volume / max    -> audioService.setVolume()
 * Both engines (learning and AAC) read cards and settings from here.
 *
 * Offline: fetchChildBundle() falls back to the copy stored on the tablet,
 * and a failed refresh keeps the bundle already on screen.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { bundleMediaUrls, fetchChildBundle, type ChildBundle } from '../services/childBundle';
import { audioService } from '../services/audioService';
import { warmMediaCache } from '../services/pwa';

interface ProfileContextValue {
  bundle: ChildBundle;
  /** Re-load after something changed on the server (e.g. a session finished). */
  refresh(): Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children?: ReactNode }) {
  const [bundle, setBundle] = useState<ChildBundle | null>(null);
  const [failed, setFailed] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setBundle(await fetchChildBundle());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Apply the sensory settings whenever they change.
  useEffect(() => {
    if (!bundle) return;
    const { animationsOn, volume, maxVolume } = bundle.settings;
    document.documentElement.dataset.animations = animationsOn ? 'on' : 'off';
    audioService.setVolume(volume, maxVolume);
    return () => {
      delete document.documentElement.dataset.animations;
    };
  }, [bundle]);

  // Offline: fetch all of this child's pictures and recordings in the
  // background, so the service worker has them before the Wi-Fi goes.
  useEffect(() => {
    if (bundle) void warmMediaCache(bundleMediaUrls(bundle));
  }, [bundle]);

  if (!bundle) {
    // Calm, fixed-size placeholder while loading: no spinner.
    return (
      <div className="flex min-h-full items-center justify-center">
        <p className="text-xl text-calm-muted">{failed ? 'Please ask your teacher for help.' : 'Getting ready…'}</p>
      </div>
    );
  }

  return <ProfileContext.Provider value={{ bundle, refresh }}>{children ?? <Outlet />}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error('useProfile must be used inside <ProfileProvider>');
  return ctx;
}
