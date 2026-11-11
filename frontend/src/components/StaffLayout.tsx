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
 * - Screen sizes: from 1024 px the full sidebar; 768–1023 px (tablet
 *   portrait) an icon rail; below 768 px (phones) no sidebar but a menu
 *   button in the top bar that opens the same links in a drawer.
 * - The top bar's status is honest: when this screen last got data, and
 *   whether this browser is offline (services/staffLive.ts).
 * - The subtitle line is always reserved, so the page doesn't jump when it
 *   arrives with the data.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';
import { useStaffZoom } from '../app/viewportZoom';
import { SymbolCredit } from './SymbolCredit';
import { Mascot } from './Mascot';
import { AdminIcon, CloseIcon, DashboardIcon, LibraryIcon, LogoutIcon, MenuIcon, ReportsIcon, StudentsIcon } from './icons';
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
  useStaffZoom();
  const updateWaiting = useSyncExternalStore(subscribeUpdate, isUpdateWaiting);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  return (
    <div className="staff-theme flex min-h-full">
      <aside className="no-print hidden w-16 shrink-0 border-r border-calm-line bg-calm-surface md:block lg:w-60">
        {/* The aside fills the page height; its content stays in view while scrolling. */}
        <div className="sticky top-0 flex h-dvh flex-col">
          <div className="flex h-16 items-center gap-2 px-3 lg:px-5">
            <Mascot size={34} />
            <span className="hidden text-lg font-bold tracking-tight text-calm-accent lg:inline">EchoLink</span>
          </div>
          <NavItems rail />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-20 flex min-h-16 flex-wrap items-center gap-x-3 gap-y-1 border-b border-calm-line bg-calm-surface/95 px-[max(1rem,env(safe-area-inset-left))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur sm:gap-x-4 md:px-6">
          <button
            ref={menuButton}
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="staff-menu"
            className="-ml-1.5 grid h-11 w-11 shrink-0 place-items-center rounded-lg text-calm-ink hover:bg-calm-bg md:hidden"
          >
            <MenuIcon />
          </button>
          {/* At least 12rem for the title: on a phone the actions wrap to a second line instead of squeezing it. */}
          <div className="min-w-0 flex-[1_1_12rem]">
            <h1 className="text-xl font-semibold tracking-tight [overflow-wrap:anywhere] md:truncate">{title}</h1>
            <p className="min-h-6 text-sm leading-6 text-calm-muted md:truncate">{subtitle}</p>
          </div>
          {/* Phones: the actions and status always on their own row (no re-wrapping when data arrives). */}
          <div className="ml-auto flex flex-wrap items-center justify-end gap-3 max-md:basis-full max-md:justify-start">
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
        {/* At least a screen tall, so the footer starts below the fold and loading content never pushes it around. */}
        <main className="mx-auto min-h-dvh w-full max-w-7xl flex-1 px-[max(1rem,env(safe-area-inset-left))] py-4 sm:px-6 sm:py-6">{children}</main>
        <SymbolCredit className="no-print px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center" />
      </div>

      {menuOpen && (
        <MenuDrawer
          onClose={() => {
            setMenuOpen(false);
            menuButton.current?.focus();
          }}
        />
      )}
    </div>
  );
}

/** Navigation, the signed-in person and Log out. `rail`: the sidebar (icons only below 1024 px). */
function NavItems({ rail = false, onNavigate }: { rail?: boolean; onNavigate?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const items = user?.role === 'ADMIN' ? [...NAV, ADMIN_NAV] : NAV;
  const label = rail ? 'hidden lg:inline' : '';
  const initials = (user?.name ?? '?')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      <nav aria-label="Main" className={`flex flex-1 flex-col gap-1 px-2 py-3 ${rail ? 'lg:px-3' : 'px-3'}`}>
        {items.map(({ to, label: text, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={text}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium ${
                isActive ? 'bg-accent-soft text-accent-strong' : 'text-calm-muted hover:bg-calm-bg hover:text-calm-ink'
              }`
            }
          >
            <Icon className="h-5 w-5 shrink-0" />
            <span className={label}>{text}</span>
          </NavLink>
        ))}
      </nav>
      <div className={`border-t border-calm-line p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] ${rail ? 'lg:p-3' : 'p-3'}`}>
        <div className="flex items-center gap-3 px-1 py-2">
          <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent-strong">
            {initials}
          </span>
          <div className={`min-w-0 ${rail ? 'hidden lg:block' : ''}`}>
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
          className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-calm-muted hover:bg-calm-bg hover:text-calm-ink"
        >
          <LogoutIcon className="h-5 w-5 shrink-0" />
          <span className={label}>Log out</span>
        </button>
      </div>
    </>
  );
}

/** Phones: the sidebar's links in a drawer. Escape, the backdrop or a link closes it. */
function MenuDrawer({ onClose }: { onClose: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    panel.current?.querySelector<HTMLElement>('a, button')?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="no-print fixed inset-0 z-40 md:hidden">
      <button type="button" aria-label="Close menu" tabIndex={-1} onClick={onClose} className="absolute inset-0 bg-calm-ink/30" />
      <div
        ref={panel}
        id="staff-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-calm-surface pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] shadow-lifted"
      >
        <div className="flex h-16 items-center gap-2 px-5">
          <Mascot size={34} />
          <span className="flex-1 text-lg font-bold tracking-tight text-calm-accent">EchoLink</span>
          <button type="button" onClick={onClose} aria-label="Close menu" className="-mr-2 grid h-11 w-11 place-items-center rounded-lg hover:bg-calm-bg">
            <CloseIcon />
          </button>
        </div>
        <NavItems onNavigate={onClose} />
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
  // Before the first data: an invisible pill of the same size, so the top bar never re-wraps.
  if (!live.updatedAt) {
    return (
      <span aria-hidden className="invisible inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium">
        <span className="h-2 w-2" />
        Live · 00:00<span className="hidden sm:inline">· latest activity 5 min ago</span>
      </span>
    );
  }
  const fresh = now - live.updatedAt < 60_000;
  return (
    <span role="status" className="inline-flex items-center gap-2 rounded-full bg-ok-soft px-3 py-1 text-xs font-medium text-ok" title="Records still waiting on a tablet appear after it uploads them (see the tablet's home screen).">
      <span aria-hidden className="h-2 w-2 rounded-full bg-ok" />
      {fresh ? 'Live' : 'Updated'} · {timeFmt.format(live.updatedAt)}
      {live.latestActivityAt && <span className="hidden font-normal text-calm-muted sm:inline">· latest activity {timeAgo(live.latestActivityAt, now)}</span>}
    </span>
  );
}
