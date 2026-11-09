/**
 * Frontend route guard (Security & Privacy).
 *
 * Keeps each role on its own interface: a child can never navigate to
 * /teacher or /admin screens. This is for the user experience only. The real
 * enforcement is on the backend (authenticate -> requireRole -> ownsStudent),
 * which rejects a child token even if someone bypasses this guard.
 */
import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from '../services/authStorage';
import { useAuth } from './AuthProvider';

/** Where each role lands after login. */
export function homeFor(role: Role): string {
  return role === 'CHILD' ? '/child' : role === 'ADMIN' ? '/admin' : '/teacher';
}

export function RequireRole({ roles, children }: { roles: Role[]; children: ReactNode }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    // Children go back to the picture login; staff to the password login.
    const loginPath = roles.includes('CHILD') ? '/' : '/staff/login';
    return <Navigate to={loginPath} replace state={{ from: location.pathname }} />;
  }
  if (!roles.includes(user.role)) {
    return <Navigate to={homeFor(user.role)} replace />;
  }
  return <>{children}</>;
}
