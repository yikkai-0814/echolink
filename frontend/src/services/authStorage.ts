/**
 * Keeps the logged-in user and token on the device.
 *
 * Stored in localStorage (not just memory) so a child's tablet still opens
 * straight to their board when it is offline or restarted.
 * Trade-off (README): localStorage is readable by any script on the page, so
 * the app must not load third-party scripts (XSS risk).
 */
export type Role = 'ADMIN' | 'TEACHER' | 'CHILD';

export interface SessionUser {
  id: string;
  role: Role;
  name: string;
}

export interface StoredAuth {
  token: string;
  user: SessionUser;
}

const KEY = 'echolink.auth';

export const authStorage = {
  load(): StoredAuth | null {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as StoredAuth) : null;
    } catch {
      return null;
    }
  },
  save(auth: StoredAuth) {
    localStorage.setItem(KEY, JSON.stringify(auth));
  },
  clear() {
    localStorage.removeItem(KEY);
  },
};
