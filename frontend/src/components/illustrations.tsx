/**
 * Simple illustrated icons for the child home screen.
 * Flat pastel fills with one ink outline, so they read clearly without
 * being busy. Decorative only (the tile's text label names the action).
 */
import { NUMBERS_TILE } from './pictures';

const INK = '#3b3747';

/** Learn: two picture cards (one showing an apple) and a reward star. */
/** `className` (e.g. a fluid size) overrides `size`: CSS beats the SVG width/height attributes. */
export function LearnIllustration({ size = 132, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden>
      <rect x="34" y="14" width="60" height="74" rx="12" fill="#ece5f6" stroke={INK} strokeWidth="3" transform="rotate(9 64 51)" />
      <rect x="20" y="26" width="60" height="74" rx="12" fill="#ffffff" stroke={INK} strokeWidth="3" transform="rotate(-6 50 63)" />
      {/* apple */}
      <path d="M49 52c-14-6-24 4-21 18 2 12 12 20 21 15 9 5 19-3 21-15 3-14-7-24-21-18z" fill="#f4a7a0" stroke={INK} strokeWidth="2.5" />
      <path d="M49 52c0-6 2-10 5-12" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="59" cy="44" rx="7" ry="3.5" fill="#9fd6ae" stroke={INK} strokeWidth="2" transform="rotate(-20 59 44)" />
      {/* star */}
      <path
        d="M96 66l4.4 9 9.9 1.4-7.2 7 1.7 9.8-8.8-4.6-8.8 4.6 1.7-9.8-7.2-7 9.9-1.4z"
        fill="#efbf4f"
        stroke="#c9952a"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Talk: a speech bubble holding two picture symbols, plus a small reply bubble. */
export function TalkIllustration({ size = 132, className }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={className} aria-hidden>
      <path d="M22 16h76a14 14 0 0114 14v38a14 14 0 01-14 14H46l-16 16 3-16h-11A14 14 0 018 68V30a14 14 0 0114-14z" fill="#ffffff" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      {/* picture symbol 1: glass of water */}
      <rect x="20" y="28" width="34" height="40" rx="8" fill="#dcebf8" stroke={INK} strokeWidth="2.5" />
      <path d="M29 38h16l-2 22h-12z" fill="#ffffff" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M30 47h14l-1.3 13h-11.4z" fill="#9cc7ea" />
      {/* picture symbol 2: apple */}
      <rect x="64" y="28" width="34" height="40" rx="8" fill="#ffe4d4" stroke={INK} strokeWidth="2.5" />
      <path d="M81 44c-7-3-12 2-10.5 9 1 6 6 10 10.5 7.5 4.5 2.5 9.5-1.5 10.5-7.5 1.5-7-3.5-12-10.5-9z" fill="#f4a7a0" stroke={INK} strokeWidth="2.2" />
      <path d="M81 44c0-3 1-5 2.5-6" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="86.5" cy="40" rx="3.6" ry="1.8" fill="#9fd6ae" stroke={INK} strokeWidth="1.5" transform="rotate(-20 86.5 40)" />
      {/* reply bubble with three calm dots */}
      <rect x="70" y="88" width="42" height="22" rx="11" fill="#ddf1e4" stroke={INK} strokeWidth="2.5" />
      <circle cx="82" cy="99" r="2.6" fill={INK} />
      <circle cx="91" cy="99" r="2.6" fill={INK} />
      <circle cx="100" cy="99" r="2.6" fill={INK} />
    </svg>
  );
}

/** Numbers: the design's own picture (three number blocks). */
export function NumbersIllustration({ className }: { className?: string }) {
  return <img src={NUMBERS_TILE} alt="" draggable={false} className={className} />;
}
