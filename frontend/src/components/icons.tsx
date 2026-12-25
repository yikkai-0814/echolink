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

export const SpeakerIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 9h4l5-4v14l-5-4H4z" />
    <path d="M16.5 8.5a5 5 0 010 7" />
  </svg>
);

export const HomeIcon = ({ className = 'h-8 w-8' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 11l9-7 9 7" />
    <path d="M5 10v10h14V10" />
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

/** Folder tab icons, chosen by the folder's key (data), with a plain folder as fallback. */
export const FOLDER_ICONS: Record<string, (p: IconProps) => JSX.Element> = {
  'food-drinks': ({ className = 'h-7 w-7' }) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
      <path d="M5 8h7l-1 12H6z" />
      <path d="M8.5 8 9.5 3" />
      <circle cx="17" cy="15" r="4" />
      <path d="M17 11c0-1.5 1-2.5 2-3" />
    </svg>
  ),
  school: ({ className = 'h-7 w-7' }) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
      <path d="M4 5.5C6.5 4.5 9 4.5 12 6c3-1.5 5.5-1.5 8-.5V19c-2.5-1-5-1-8 .5-3-1.5-5.5-1.5-8-.5z" />
      <path d="M12 6v13.5" />
    </svg>
  ),
  emotions: ({ className = 'h-7 w-7' }) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M8.5 10.5q1-1.2 2 0M13.5 10.5q1-1.2 2 0M8.5 14.5q3.5 3 7 0" />
    </svg>
  ),
  objects: ({ className = 'h-7 w-7' }) => (
    <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
      <circle cx="8" cy="15" r="4.5" />
      <path d="M13 6h7v7h-7z" />
    </svg>
  ),
};
export const FolderIcon = ({ className = 'h-7 w-7' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <path d="M3.5 6.5h6l2 2h9v10h-17z" />
  </svg>
);

// Staff portal (sidebar, tables)
export const DashboardIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <rect x="4" y="4" width="7" height="8" rx="1.5" />
    <rect x="13" y="4" width="7" height="5" rx="1.5" />
    <rect x="13" y="11" width="7" height="9" rx="1.5" />
    <rect x="4" y="14" width="7" height="6" rx="1.5" />
  </svg>
);
export const StudentsIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <circle cx="9" cy="8.5" r="3.2" />
    <path d="M3.5 19c.6-3.4 2.8-5.2 5.5-5.2s4.9 1.8 5.5 5.2" />
    <circle cx="16.8" cy="9.5" r="2.5" />
    <path d="M16 13.9c2.4-.2 4.1 1.4 4.6 4.1" />
  </svg>
);
export const LibraryIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <rect x="4" y="4" width="7" height="7" rx="1.5" />
    <rect x="13" y="4" width="7" height="7" rx="1.5" />
    <rect x="4" y="13" width="7" height="7" rx="1.5" />
    <path d="M16.5 14v5M14 16.5h5" />
  </svg>
);
export const ReportsIcon = ({ className = 'h-5 w-5' }: IconProps) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden {...line}>
    <path d="M4 20h16" />
    <path d="M7 16v-5M12 16V6M17 16v-8" />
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
