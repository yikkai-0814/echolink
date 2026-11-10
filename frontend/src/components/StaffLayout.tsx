/**
 * Page frame for the Teacher / Admin portal (SaaS dashboard style):
 *
 *   ┌──────────┬──────────────────────────────────────────────┐
 *   │ EchoLink │ Title                  [actions] ● Live 13:45 │  <- top bar
 *   │ Dashboard├──────────────────────────────────────────────┤
 *   │ Students │                                              │
 *   │ Content  │   page content                               │
 *   │ Reports  │                                              │
 *   │ (Admin)  │                                              │
 *   │ ──────── │                                              │
 *   │ Cikgu A. │                                              │
 *   │ Log out  │                                              │
 *   └──────────┴──────────────────────────────────────────────┘
 *
 * - `.staff-theme` switches every token to the neutral staff palette and
 *   the Inter font (theme.css); child screens are not affected.
 * - Below 1024 px (tablet portrait) the sidebar becomes an icon rail.
 * - The top bar's status is honest: when this screen last got data, and
 *   whether this browser is offline (services/staffLive.ts).
 */
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';
import { SymbolCredit } from './SymbolCredit';
import { Mascot } from './Mascot';
import { AdminIcon, DashboardIcon, LibraryIcon, LogoutIcon, ReportsIcon, StudentsIcon } from './icons';
import { applyUpdateAtSafePoint, isUpdateWaiting, subscribeUpdate } from '../services/pwa';
import { timeAgo, useStaffLive } from '../services/staffLive';

const NAV = [
  { to: '/teacher', label: 'Dashboard', icon: DashboardIcon, end: true },
  { to: '/teacher/students', label: 'Students', icon: StudentsIcon, end: false },
  { to: '/teacher/content', label: 'Content library', icon: LibraryIcon, end: true },
  { to: '/teacher/reports', label: 'Reports', icon: ReportsIcon, end: true },
];
const ADMIN_NAV = { to: '/admin', label: 'Admin', icon: AdminIcon, end: true };

const timeFmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });

interface Props {
  title: string;
  subtitle?: ReactNode;
  /** Buttons at the right of the top bar (e.g. Print). */
  actions?: ReactNode;
  children: ReactNode;
}

export function StaffLayout({ title, subtitle, actions, children }: Props) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = user?.role === 'ADMIN' ? [...NAV, ADMIN_NAV] : NAV;
  const updateWaiting = useSyncExternalStore(subscribeUpdate, isUpdateWaiting);
  const initials = (user?.name ?? '?')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <div className="staff-theme flex min-h-full">
      <aside className="no-print w-16 shrink-0 border-r border-calm-line bg-calm-surface lg:w-60">
        {/* The aside fills the page height; its content stays in view while scrolling. */}
        <div className="sticky top-0 flex h-dvh flex-col">
        <div className="flex h-16 items-center gap-2 px-3 lg:px-5">
          <Mascot size={34} />
          <span className="hidden text-lg font-bold tracking-tight text-calm-accent lg:inline">EchoLink</span>
        </div>
        <nav aria-label="Main" className="flex flex-1 flex-col gap-1 px-2 py-3 lg:px-3">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={label}
              className={({ isActive }) =>
                `flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium ${
                  isActive ? 'bg-accent-soft text-accent-strong' : 'text-calm-muted hover:bg-calm-bg hover:text-calm-ink'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="hidden lg:inline">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-calm-line p-2 lg:p-3">
          <div className="flex items-center gap-3 px-1 py-2">
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent-strong">
              {initials}
            </span>
            <div className="hidden min-w-0 lg:block">
              <p className="truncate text-sm font-semibold">{user?.name}</p>
              <p className="text-xs text-calm-muted">{user?.role === 'ADMIN' ? 'Administrator' : 'Teacher'}</p>
            </div>
          </div>
          <button
            type="button"
            title="Log out"
            onClick={() => {
              logout();
              navigate('/staff/login');
            }}
            className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-calm-muted hover:bg-calm-bg hover:text-calm-ink"
          >
            <LogoutIcon className="h-5 w-5 shrink-0" />
            <span className="hidden lg:inline">Log out</span>
          </button>
        </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 border-b border-calm-line bg-calm-surface/95 px-6 py-2 backdrop-blur">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="truncate text-sm text-calm-muted">{subtitle}</p>}
          </div>
          <div className="ml-auto flex items-center gap-3">
            {actions}
            <LiveStatus />
          </div>
        </header>
        {updateWaiting && (
          <p role="status" className="no-print flex flex-wrap items-center justify-center gap-3 bg-warn-soft px-6 py-2 text-sm text-warn">
            A new version of EchoLink is ready.
            <button type="button" className="rounded-md bg-calm-surface px-3 py-1 font-medium text-calm-ink shadow-soft" onClick={applyUpdateAtSafePoint}>
              Reload now
            </button>
          </p>
        )}
        <main className="mx-auto w-full max-w-7xl flex-1 px-6 py-6">{children}</main>
        <SymbolCredit className="no-print px-6 pb-6 text-center" />
      </div>
    </div>
  );
}

/** "● Live · updated 13:45 · latest activity 5 min ago" / "Offline – showing last data". */
function LiveStatus() {
  const live = useStaffLive();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);

  if (!live.online || live.failed) {
    return (
      <span role="status" className="inline-flex items-center gap-2 rounded-full bg-warn-soft px-3 py-1 text-xs font-medium text-warn">
        <span aria-hidden className="h-2 w-2 rounded-full bg-warn" />
        {live.online ? 'Cannot reach the server – showing last data' : 'Offline – showing last data'}
      </span>
    );
  }
  if (!live.updatedAt) return null;
  const fresh = now - live.updatedAt < 60_000;
  return (
    <span role="status" className="inline-flex items-center gap-2 rounded-full bg-ok-soft px-3 py-1 text-xs font-medium text-ok" title="Records still waiting on a tablet appear after it uploads them (see the tablet's home screen).">
      <span aria-hidden className="h-2 w-2 rounded-full bg-ok" />
      {fresh ? 'Live' : 'Updated'} · {timeFmt.format(live.updatedAt)}
      {live.latestActivityAt && <span className="hidden font-normal text-calm-muted sm:inline">· latest activity {timeAgo(live.latestActivityAt, now)}</span>}
    </span>
  );
}
