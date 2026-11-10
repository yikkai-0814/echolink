/**
 * What the staff portal's top bar says about how fresh its data is.
 *
 * Honest by design: the server cannot know about records still waiting on a
 * tablet (each tablet shows that on its own home screen), so the portal
 * never claims "all tablets synced". It says when THIS screen last got data
 * from the server, whether this browser is offline, and when the latest
 * child activity it has seen happened.
 *
 * Screens that load data call markRefreshed(); screens that know about child
 * activity pass its time.
 */
import { useSyncExternalStore } from 'react';

export interface StaffLiveState {
  online: boolean;
  updatedAt: number | null;
  latestActivityAt: number | null;
  failed: boolean;
}

let state: StaffLiveState = {
  online: typeof navigator === 'undefined' ? true : navigator.onLine !== false,
  updatedAt: null,
  latestActivityAt: null,
  failed: false,
};
const listeners = new Set<() => void>();
const set = (patch: Partial<StaffLiveState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

export function markRefreshed(latestActivity?: string | number | null) {
  const latest = latestActivity ? new Date(latestActivity).getTime() : null;
  set({
    updatedAt: Date.now(),
    failed: false,
    latestActivityAt: latest && latest > (state.latestActivityAt ?? 0) ? latest : state.latestActivityAt,
  });
}

export const markRefreshFailed = () => set({ failed: true });

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => set({ online: true }));
  window.addEventListener('offline', () => set({ online: false }));
}

export function useStaffLive(): StaffLiveState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => state,
  );
}

/** "just now", "5 min ago", "3 h ago", "2 days ago" */
export function timeAgo(at: number | string, now = Date.now()): string {
  const min = Math.round((now - new Date(at).getTime()) / 60_000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
