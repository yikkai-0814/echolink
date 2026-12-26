/**
 * Page frame for the Teacher / Admin portal:
 *
 *    EchoLink  ╭───────────────────────────────────────────────╮
 *    Dashboard │ Title                   [actions] Live · 13:45 │
 *   [Students] │ subtitle                                       │
 *    Content   │                                                │
 *    Reports   │   page content (white boxes with a thin line)  │
 *    (Admin)   │                                                │
 *              │                                                │
 *    Cikgu A.  │                                                │
 *    Log out   ╰───────────────────────────────────────────────╯
 *
 * - `.staff-theme` switches every token to the grey and blue staff palette
 *   and the Geist font (theme.css); child screens are not affected.
 * - Screen sizes: from 1024 px the full sidebar; 768–1023 px (tablet
 *   portrait) an icon rail; below 768 px (phones) no sidebar but a menu
 *   button at the top that opens the same links in a drawer.
 * - The status is honest: when this screen last got data, and
 *   whether this browser is offline (services/staffLive.ts).
 * - The subtitle line is always reserved, so the page doesn't jump when it
 *   arrives with the data.
 */
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../app/AuthProvider';
import { useStaffZoom } from '../app/viewportZoom';
import { Logo } from './Logo';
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
  /** Buttons at the right of the title (e.g. Print). */
  actions?: ReactNode;
  children: ReactNode;
}

export function StaffLayout({ title, subtitle, actions, children }: Props) {
  useStaffZoom();
  const updateWaiting = useSyncExternalStore(subscribeUpdate, isUpdateWaiting);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  return (
    <div className="staff-theme flex min-h-full flex-col md:flex-row md:gap-3 md:p-3 print:block print:bg-white print:p-0">
      <aside className="no-print hidden w-14 shrink-0 md:block lg:w-52">
        {/* The aside fills the page height; its content stays in view while scrolling. */}
        <div className="sticky top-3 flex h-[calc(100dvh-1.5rem)] flex-col overflow-y-auto pt-4">
          <div className="flex items-center gap-2.75 px-2.5 pb-5.5">
            <Logo />
            <span className="hidden text-xl font-semibold tracking-tight lg:inline">EchoLink</span>
          </div>
          <NavItems rail />
        </div>
      </aside>

      {/* Phones: always in reach at the top. */}
      <div className="no-print sticky top-0 z-20 flex items-center gap-2 bg-calm-bg px-[max(0.75rem,env(safe-area-inset-left))] pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 md:hidden">
        <button
          ref={menuButton}
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="staff-menu"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-[0.6875rem] hover:bg-calm-surface"
        >
          <MenuIcon />
        </button>
        <Logo className="size-8" />
        <span className="text-lg font-semibold tracking-tight">EchoLink</span>
      </div>

      {/* At least a screen tall, so the page keeps its height while content loads. */}
      <main className="flex min-h-dvh min-w-0 flex-1 flex-col rounded-t-[1.25rem] bg-calm-surface px-[max(1rem,env(safe-area-inset-left))] pt-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 md:min-h-[calc(100dvh-1.5rem)] md:rounded-[1.25rem] md:shadow-[0_1px_3px_rgb(22_27_38/0.07)] lg:px-7 lg:pt-6.5 lg:pb-7.5 print:p-0 print:shadow-none">
        {updateWaiting && (
          <p role="status" className="no-print mb-4 flex flex-wrap items-center justify-center gap-3 rounded-[0.625rem] bg-warn-soft px-4 py-2 text-sm text-warn">
            A new version of EchoLink is ready.
            <button type="button" className="min-h-9 rounded-lg bg-calm-surface px-3 font-semibold text-calm-ink" onClick={applyUpdateAtSafePoint}>
              Reload now
            </button>
          </p>
        )}
        <header className="no-print mb-5 flex flex-wrap items-center gap-x-5 gap-y-3">
          {/* At least 14rem for the title: on a phone the actions wrap to a second line instead of squeezing it. */}
          <div className="min-w-0 flex-[1_1_14rem]">
            <h1 className="text-[1.75rem] leading-tight font-semibold tracking-[-0.025em] [overflow-wrap:anywhere]">{title}</h1>
            <p className="mt-0.75 min-h-[1lh] text-calm-muted">{subtitle}</p>
          </div>
          {/* Phones: the actions and status always on their own row (no re-wrapping when data arrives). */}
          <div className="flex flex-wrap items-center gap-3 max-md:basis-full md:justify-end">
            {actions}
            <LiveStatus />
          </div>
        </header>
        <div className="flex w-full max-w-[90rem] flex-1 flex-col gap-4">{children}</div>
      </main>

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
  const label = rail ? 'sr-only lg:not-sr-only' : '';
  const initials = (user?.name ?? '?')
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      <nav aria-label="Main" className={`flex flex-1 flex-col gap-1 ${rail ? 'lg:px-2' : 'px-3'}`}>
        {items.map(({ to, label: text, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={text}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex min-h-11 items-center gap-3.25 rounded-[0.6875rem] ${rail ? 'justify-center lg:justify-start lg:px-3' : 'px-3'} ${
                isActive ? 'bg-calm-surface font-semibold text-accent-strong shadow-[0_1px_3px_rgb(22_27_38/0.12)]' : 'font-medium text-[#3c4454] hover:bg-calm-surface/60'
              }`
            }
          >
            <Icon className="size-6 shrink-0" />
            <span className={label}>{text}</span>
          </NavLink>
        ))}
      </nav>
      {/* The signed-in person, in a box in line with the menu. A long name takes two lines. */}
      <div className={`mt-3 mb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 ${rail ? 'lg:px-2' : 'px-3'}`}>
        <div
          className={`flex items-center gap-2.5 rounded-[0.6875rem] ${
            rail ? 'max-lg:flex-col max-lg:gap-1 lg:bg-calm-surface lg:p-2.5 lg:shadow-[0_1px_3px_rgb(22_27_38/0.07)]' : 'bg-calm-surface p-2.5'
          }`}
        >
          <span aria-hidden className="grid size-9.5 shrink-0 place-items-center rounded-full bg-[#d6e2fa] text-xs font-semibold text-accent-strong">
            {initials}
          </span>
          <div className="min-w-0 flex-1">
            <p title={user?.name} className={`line-clamp-2 text-sm leading-tight font-semibold [overflow-wrap:anywhere] ${rail ? 'max-lg:hidden' : ''}`}>
              {user?.name}
            </p>
            <button
              type="button"
              title="Log out"
              onClick={() => {
                logout();
                navigate('/staff/login');
              }}
              className={`inline-flex items-center text-xs text-calm-muted hover:text-calm-ink hover:underline ${rail ? 'min-h-6 max-lg:min-h-11 max-lg:min-w-11 max-lg:justify-center' : 'min-h-11'}`}
            >
              {rail && <LogoutIcon className="size-6 lg:hidden" />}
              <span className={label}>Log out</span>
            </button>
          </div>
        </div>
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
        className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto bg-calm-bg pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] shadow-lifted"
      >
        <div className="flex h-16 items-center gap-2 px-5">
          <Logo />
          <span className="flex-1 text-xl font-semibold tracking-tight text-calm-ink">EchoLink</span>
          <button type="button" onClick={onClose} aria-label="Close menu" className="-mr-2 grid h-11 w-11 place-items-center rounded-lg hover:bg-calm-surface">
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
      <span role="status" className="inline-flex items-center gap-2 rounded-lg bg-warn-soft px-2.75 py-1.25 text-xs font-medium text-warn">
        <span aria-hidden className="h-2 w-2 rounded-full bg-warn" />
        {live.online ? 'Cannot reach the server – showing last data' : 'Offline – showing last data'}
      </span>
    );
  }
  // Before the first data: an invisible pill of the same size, so the title row never re-wraps.
  if (!live.updatedAt) {
    return (
      <span aria-hidden className="invisible inline-flex items-center gap-2 rounded-lg px-2.75 py-1.25 text-xs font-medium">
        <span className="h-2 w-2" />
        Live · 00:00<span className="hidden sm:inline">· latest activity 5 min ago</span>
      </span>
    );
  }
  const fresh = now - live.updatedAt < 60_000;
  return (
    <span role="status" className="inline-flex items-center gap-2 rounded-lg bg-ok-soft px-2.75 py-1.25 text-xs font-medium text-ok" title="Records still waiting on a tablet appear after it uploads them (see the tablet's home screen).">
      <span aria-hidden className="h-2 w-2 rounded-full bg-ok" />
      {fresh ? 'Live' : 'Updated'} · {timeFmt.format(live.updatedAt)}
      {live.latestActivityAt && <span className="hidden font-normal text-calm-muted sm:inline">· latest activity {timeAgo(live.latestActivityAt, now)}</span>}
    </span>
  );
}
