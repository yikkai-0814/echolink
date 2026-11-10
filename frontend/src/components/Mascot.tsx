/**
 * "Echo", EchoLink's mascot: an original, simple, round bird.
 *
 * Design rules (low sensory load):
 * - shown ONLY on the picture login card and the "All done" screen
 * - static: it never moves, blinks or talks on its own
 * - soft pastel colours, closed smiling eyes (no staring eye contact),
 *   one clear outline colour, no text
 */
export function Mascot({ size = 140, className = '' }: { size?: number; className?: string }) {
  const ink = '#3b3747';
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label="Echo the bird">
      {/* soft ground shadow */}
      <ellipse cx="100" cy="186" rx="52" ry="7" fill={ink} opacity="0.07" />
      {/* feet */}
      <path d="M84 170v12M116 170v12" stroke="#e59e6d" strokeWidth="6" strokeLinecap="round" />
      {/* head tuft */}
      <path d="M94 52c2-14 12-20 22-16-8 4-10 10-8 18" fill="#bfdcf2" stroke={ink} strokeWidth="4" strokeLinejoin="round" />
      {/* body */}
      <ellipse cx="100" cy="112" rx="70" ry="64" fill="#bfdcf2" stroke={ink} strokeWidth="4" />
      {/* belly */}
      <ellipse cx="100" cy="132" rx="42" ry="36" fill="#fff4e2" />
      {/* wings */}
      <path d="M36 118c-10 14-6 32 10 36 4-14 2-26-10-36z" fill="#a9cbe8" stroke={ink} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M164 118c10 14 6 32-10 36-4-14-2-26 10-36z" fill="#a9cbe8" stroke={ink} strokeWidth="3.5" strokeLinejoin="round" />
      {/* closed, smiling eyes */}
      <path d="M70 98q9-9 18 0M112 98q9-9 18 0" fill="none" stroke={ink} strokeWidth="4.5" strokeLinecap="round" />
      {/* cheeks */}
      <circle cx="66" cy="114" r="8" fill="#f6c1c9" />
      <circle cx="134" cy="114" r="8" fill="#f6c1c9" />
      {/* beak */}
      <path d="M92 108h16l-8 11z" fill="#f4b183" stroke={ink} strokeWidth="3" strokeLinejoin="round" />
    </svg>
  );
}
