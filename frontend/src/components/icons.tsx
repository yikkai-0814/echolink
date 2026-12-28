/**
 * Small line icons (no icon font, so nothing extra to download or cache).
 * The bigger pictures (home tiles, profile animals) are files: see pictures.ts.
 */
type IconProps = { className?: string };

export const StarIcon = ({ className = 'h-6 w-6' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor" stroke="#c9952a" strokeWidth="1.2" strokeLinejoin="round">
    <path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
  </svg>
);

/** Child: hear it. White inside, so it stands out on the yellow buttons. */
export const SpeakerIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 60 60" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M8 23v14h10l14 12V11L18 23z" fill="#fff" />
    <path d="M39 22q7 8 0 16M46 15q13 15 0 30" />
  </svg>
);

export const HomeIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M5 17L18 6l13 11M9 15v15h18V15M15 30v-9h6v9" />
  </svg>
);

/** A cloud with a line through it: no connection. */
export const OfflineIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 28h16a6.5 6.5 0 0 0 1-13A9.5 9.5 0 0 0 9 14a7 7 0 0 0 1 14z" fill="#fff" />
    <path d="M6 6l24 26" />
  </svg>
);

/** A cloud with a tick: the connection is back. */
export const OnlineIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <path d="M10 28h16a6.5 6.5 0 0 0 1-13A9.5 9.5 0 0 0 9 14a7 7 0 0 0 1 14z" fill="#fff" />
    <path d="M13 20l4 4 6-7" />
  </svg>
);

export const NextIcon = ({ className = 'h-6 w-6' }: IconProps) => (
  <svg viewBox="0 0 32 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 12h26M20 3l9 9-9 9" />
  </svg>
);

export const LockIcon = ({ className = 'h-6 w-6' }: IconProps) => (
  <svg viewBox="0 0 22 26" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round">
    <path d="M3 11h16v12H3zM6 11V8a5 5 0 0 1 10 0v3" />
  </svg>
);

/** Sentence strip: remove the last card. */
export const BackspaceIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5h11v14H9l-6-7z" />
    <path d="M12.5 9.5l5 5M17.5 9.5l-5 5" />
  </svg>
);

/** Sentence strip: clear all cards. */
export const ClearIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="8.5" />
    <path d="M9 9l6 6M15 9l-6 6" />
  </svg>
);

export const ChevronLeftIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M15 5l-7 7 7 7" />
  </svg>
);

export const ChevronRightIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5l7 7-7 7" />
  </svg>
);

// ------------------------------------------------------------ phase (f) icons

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** Child: switch to the Talk board (speech bubble with two pictures). */
export const TalkIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <path d="M4 5h16v11H10l-4 3.5V16H4z" />
    <rect x="7" y="8" width="4" height="5" rx="1" />
    <rect x="13" y="8" width="4" height="5" rx="1" />
  </svg>
);

/** Child: replay the prompt (speaker with a round arrow). */
export const ReplayIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <path d="M3 10h3l4-3v10l-4-3H3z" />
    <path d="M14 8.5a5 5 0 1 1 0 7" />
    <path d="M14 5.5v3h3" />
  </svg>
);

// Staff portal (sidebar, tables)
const nav = { ...line, strokeWidth: 2 } as const;
export const DashboardIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 25 25" className={className} aria-hidden {...nav}>
    <rect x="3" y="3" width="8" height="8" rx="2" />
    <rect x="14" y="3" width="8" height="8" rx="2" />
    <rect x="3" y="14" width="8" height="8" rx="2" />
    <rect x="14" y="14" width="8" height="8" rx="2" />
  </svg>
);
export const StudentsIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 25 25" className={className} aria-hidden {...nav}>
    <circle cx="9" cy="8" r="4" />
    <path d="M2 21c0-5 3-7 7-7s7 2 7 7M16 4.5a4 4 0 0 1 0 7M18.5 14.5c2.5.8 4 2.8 4 6.5" />
  </svg>
);
export const LibraryIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 25 25" className={className} aria-hidden {...nav}>
    <rect x="3" y="5" width="13" height="17" rx="2.5" />
    <path d="M9 2.5h11a2 2 0 0 1 2 2V18M6.5 17l3-4 2 2.5 1.5-2" />
  </svg>
);
export const ReportsIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 25 25" className={className} aria-hidden {...nav}>
    <path d="M3 22h19M6 18v-6M12.5 18V5M19 18v-9" />
  </svg>
);
export const AdminIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <path d="M12 3.5 19 6v5.5c0 4.3-3 7.4-7 9-4-1.6-7-4.7-7-9V6z" />
    <path d="M9 12l2 2 4-4" />
  </svg>
);
export const LogoutIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <path d="M14 4H6v16h8" />
    <path d="M10 12h10M17 9l3 3-3 3" />
  </svg>
);
export const SearchIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <circle cx="11" cy="11" r="6" />
    <path d="M20 20l-4.5-4.5" />
  </svg>
);
export const SortIcon = ({ className = 'h-4 w-4', direction }: IconProps & { direction: 'asc' | 'desc' | null }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <path d="M8 10l4-4 4 4" opacity={direction === 'desc' ? 0.3 : 1} />
    <path d="M8 14l4 4 4-4" opacity={direction === 'asc' ? 0.3 : 1} />
  </svg>
);
export const MenuIcon = ({ className = 'h-6 w-6' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);
export const CloseIcon = ({ className = 'h-6 w-6' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
);
export const CheckIcon = ({ className = 'h-6 w-6' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line} strokeWidth={3}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </svg>
);
export const ImageIcon = ({ className = 'h-6 w-6' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
    <circle cx="9" cy="10" r="1.6" />
    <path d="M4 17l5-5 3.5 3.5L15 13l5 4.5" />
  </svg>
);
export const CameraIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v10H4z" />
    <circle cx="12" cy="13" r="3.4" />
  </svg>
);
export const MicIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <rect x="9" y="3.5" width="6" height="11" rx="3" />
    <path d="M6 11.5a6 6 0 0012 0M12 17.5V21" />
  </svg>
);
export const StopIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
    <rect x="6.5" y="6.5" width="11" height="11" rx="2" />
  </svg>
);
export const PlayIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
    <path d="M8 5.5v13l10.5-6.5z" />
  </svg>
);
