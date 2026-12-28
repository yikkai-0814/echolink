/**
 * Loads the child's bundle once for all child screens and applies the
 * Student Profile & Sensory Settings (Proposal Module 5) app-wide:
 *   - animations off  -> <html data-animations="off"> (see theme.css)
 *   - volume / max    -> audioService.setVolume()
 * Both engines (learning and AAC) read cards and settings from here.
 *
 * Offline: fetchChildBundle() falls back to the copy stored on the tablet,
 * and a failed refresh keeps the bundle already on screen. With no copy yet,
 * the "Waking up" screen waits for the server. A short load shows only the
 * meadow of the login and home screens, without any words, so it looks like
 * one page turning into the next.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Outlet } from 'react-router-dom';
import { bundleMediaUrls, fetchChildBundle, type ChildBundle } from '../services/childBundle';
import { audioService } from '../services/audioService';
import { warmMediaCache } from '../services/pwa';
import { SLOW_MS, isConnectionProblem } from '../services/serverReady';
import { MeadowScene } from '../components/MeadowScene';
import { useAuth } from './AuthProvider';
import { WakingUp } from '../components/WakingUp';

interface ProfileContextValue {
  bundle: ChildBundle;
  /** Re-load after something changed on the server (e.g. a session finished). */
  refresh(): Promise<void>;
}

const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children?: ReactNode }) {
  const [bundle, setBundle] = useState<ChildBundle | null>(null);
  const [failed, setFailed] = useState(false);
  const [waking, setWaking] = useState(false);
  const { logout } = useAuth();

  const refresh = useCallback(async () => {
    try {
      setBundle(await fetchChildBundle(setBundle));
      setFailed(false);
    } catch (err) {
      if (isConnectionProblem(err)) setWaking(true);
      else setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (bundle) return;
    // Later than the stored copy opens, so a child who has one never sees "Waking up".
    const t = window.setTimeout(() => setWaking(true), SLOW_MS);
    return () => window.clearTimeout(t);
  }, [bundle]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // The server knows this child no longer (e.g. made inactive): back to the pictures.
  useEffect(() => {
    if (failed && !bundle) logout();
  }, [failed, bundle, logout]);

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

  if (!bundle && waking && !failed) return <WakingUp onReady={() => void refresh()} />;
  if (!bundle) {
    return (
      <div aria-busy className="relative isolate min-h-full">
        <MeadowScene />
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
