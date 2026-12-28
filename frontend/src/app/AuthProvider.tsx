/**
 * Holds "who is logged in" for the whole app and exposes login/logout.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, AUTH_EXPIRED_EVENT } from '../services/apiClient';
import { authStorage, type SessionUser, type StoredAuth } from '../services/authStorage';
import { rememberChildLogin } from '../services/syncManager';
import { savedLogin } from '../services/tabletChildren';

interface AuthContextValue {
  user: SessionUser | null;
  loginChild(studentId: string): Promise<SessionUser>;
  /** Without a connection: a child who has used this tablet before. False if there is no saved login. */
  loginChildOffline(studentId: string): boolean;
  loginStaff(email: string, password: string): Promise<SessionUser>;
  logout(): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Read synchronously so a returning (possibly offline) child skips login.
  const [user, setUser] = useState<SessionUser | null>(() => authStorage.load()?.user ?? null);

  const finishLogin = useCallback((auth: StoredAuth) => {
    authStorage.save(auth);
    // A child's token is also kept with the sync queue, so records they
    // saved on this tablet can still be uploaded after they log out.
    if (auth.user.role === 'CHILD') void rememberChildLogin(auth.user.id, auth.token);
    setUser(auth.user);
    return auth.user;
  }, []);

  const loginChild = useCallback(
    async (studentId: string) => finishLogin(await api.post<StoredAuth>('/auth/child-login', { studentId })),
    [finishLogin],
  );

  const loginChildOffline = useCallback(
    (studentId: string) => {
      const saved = savedLogin(studentId);
      if (saved) finishLogin(saved);
      return saved !== null;
    },
    [finishLogin],
  );

  const loginStaff = useCallback(
    async (email: string, password: string) => finishLogin(await api.post<StoredAuth>('/auth/login', { email, password })),
    [finishLogin],
  );

  // Logging out never deletes records that are still waiting to upload
  // (they stay in IndexedDB with the child's token, see syncManager.ts).
  const logout = useCallback(() => {
    authStorage.clear();
    setUser(null);
  }, []);

  // apiClient fires this when the server says the token is no longer valid.
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
  }, []);

  const value = useMemo(() => ({ user, loginChild, loginChildOffline, loginStaff, logout }), [user, loginChild, loginChildOffline, loginStaff, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
