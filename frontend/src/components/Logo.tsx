/** The EchoLink mark (a sound going out), as on the app icon. The name stands next to it. */
export const Logo = ({ className = 'h-[2.125rem] w-[2.125rem]' }: { className?: string }) => (
  <svg viewBox="0 0 34 34" className={`shrink-0 ${className}`} aria-hidden>
    <rect width="34" height="34" rx="10" fill="#2563C9" />
    <circle cx="11" cy="17" r="4" fill="#fff" />
    <path d="M18.5 11.5a8 8 0 0 1 0 11M23 8a13 13 0 0 1 0 18" fill="none" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);
