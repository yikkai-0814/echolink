/**
 * Page frame for the Teacher / Admin portal: header with navigation and
 * logout. Navigation items depend on the role.
 */
import { useSyncExternalStore, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';
import { SymbolCredit } from './SymbolCredit';
import { applyUpdateAtSafePoint, isUpdateWaiting, subscribeUpdate } from '../services/pwa';

const NAV = {
  TEACHER: [
    { to: '/teacher', label: 'My students' },
    { to: '/teacher/content', label: 'Content builder' },
  ],
  ADMIN: [
    { to: '/admin', label: 'User management' },
    { to: '/teacher', label: 'All students' },
    { to: '/teacher/content', label: 'Content builder' },
  ],
};

export function StaffLayout({ title, children }: { title: string; children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = user?.role === 'ADMIN' ? NAV.ADMIN : NAV.TEACHER;
  const updateWaiting = useSyncExternalStore(subscribeUpdate, isUpdateWaiting);

  return (
    <div className="min-h-full">
      <header className="flex flex-wrap items-center gap-4 bg-calm-surface px-6 py-3 shadow-soft">
        <span className="text-xl font-bold text-calm-accent">EchoLink</span>
        <nav className="flex flex-1 flex-wrap gap-1">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) =>
                `rounded-xl px-3 py-2 ${isActive ? 'bg-calm-sky text-calm-ink' : 'text-calm-muted hover:bg-calm-bg'}`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <span className="text-sm text-calm-muted">{user?.name}</span>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate('/staff/login');
          }}
          className="rounded-xl border border-calm-line px-3 py-2 text-sm text-calm-muted"
        >
          Log out
        </button>
      </header>
      {updateWaiting && (
        <p role="status" className="flex flex-wrap items-center justify-center gap-3 bg-calm-butter px-6 py-2 text-sm">
          A new version of EchoLink is ready.
          <button type="button" className="rounded-lg bg-calm-surface px-3 py-1 font-medium shadow-soft" onClick={applyUpdateAtSafePoint}>
            Reload now
          </button>
        </p>
      )}
      <main className="mx-auto max-w-5xl px-6 py-6">
        <h1 className="mb-6 text-2xl font-semibold">{title}</h1>
        {children}
        <SymbolCredit className="mt-12 text-center" />
      </main>
    </div>
  );
}
