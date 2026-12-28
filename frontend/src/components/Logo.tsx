/** The EchoLink mark (a smiling speech bubble with its echo around it), as on the app icon. The name stands next to it. */
export const Logo = ({ className = 'h-[2.125rem] w-[2.125rem]' }: { className?: string }) => (
  <svg viewBox="0 0 64 64" className={`shrink-0 ${className}`} aria-hidden>
    <rect width="64" height="64" rx="19" fill="#8db4dc" />
    <path transform="translate(-10.2 -10.9) scale(1.32)" d="M32 14c-11 0-19 7.2-19 16.4 0 5.4 2.7 10 7 13-.2 2.9-1.4 5.3-3.2 7.2-.6.7-.1 1.7.8 1.6 4.4-.4 8-2 10.7-4.4 1.2.2 2.4.3 3.7.3 11 0 19-7.9 19-17.7C51 21.2 43 14 32 14z" fill="#a9c8e8" />
    <path d="M32 14c-11 0-19 7.2-19 16.4 0 5.4 2.7 10 7 13-.2 2.9-1.4 5.3-3.2 7.2-.6.7-.1 1.7.8 1.6 4.4-.4 8-2 10.7-4.4 1.2.2 2.4.3 3.7.3 11 0 19-7.9 19-17.7C51 21.2 43 14 32 14z" fill="#fffdf7" />
    <g fill="#f6c1a6"><circle cx="21" cy="33" r="2.4" /><circle cx="43" cy="33" r="2.4" /></g>
    <g fill="#3f4a5a"><circle cx="25.5" cy="28" r="2.3" /><circle cx="38.5" cy="28" r="2.3" /></g>
    <path d="M26.5 34c2.8 4 8.2 4 11 0" fill="none" stroke="#3f4a5a" strokeWidth="2.6" strokeLinecap="round" />
  </svg>
);
