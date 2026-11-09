/**
 * Page frame for the Teacher / Admin portal: header with navigation and
 * logout. Navigation items depend on the role.
 */
import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';

const NAV = {
  TEACHER: [{ to: '/teacher', label: 'My students' }],
  ADMIN: [
    { to: '/admin', label: 'User management' },
    { to: '/teacher', label: 'All students' },
  ],
};

export function StaffLayout({ title, children }: { title: string; children: ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = user?.role === 'ADMIN' ? NAV.ADMIN : NAV.TEACHER;

  return (
    <div className="min-h-full">
      <header className="flex flex-wrap items-center gap-4 border-b border-calm-line bg-calm-surface px-6 py-3">
        <span className="text-xl font-semibold text-calm-sky">EchoLink</span>
        <nav className="flex flex-1 flex-wrap gap-1">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 ${isActive ? 'bg-calm-sky-soft text-calm-ink' : 'text-calm-muted hover:bg-calm-bg'}`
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
          className="rounded-lg border border-calm-line px-3 py-2 text-sm text-calm-muted"
        >
          Log out
        </button>
      </header>
      <main className="mx-auto max-w-5xl px-6 py-6">
        <h1 className="mb-6 text-2xl font-semibold">{title}</h1>
        {children}
      </main>
    </div>
  );
}
