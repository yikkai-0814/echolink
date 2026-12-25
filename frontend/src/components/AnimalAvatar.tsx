/**
 * Animal avatars for children enrolled without a photo, each on its own
 * background colour, so two children are told apart by shape AND colour.
 *
 * Bear, panda, rabbit and cat are picture files, shown exactly as they are.
 * Dog, fox, owl and frog have no picture file yet and are drawn here.
 */
import type { ReactNode } from 'react';
import type { Animal } from './avatarChoice';
import { ANIMAL_PICTURES } from './pictures';

const INK = '#3b3747';
const CHEEK = '#f6c1c9';

/** Shared face: closed happy eyes, cheeks and a small smile. */
function Face({ y = 64, eyeGap = 15, smile = true }: { y?: number; eyeGap?: number; smile?: boolean }) {
  return (
    <g fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round">
      <path d={`M${60 - eyeGap - 5} ${y}q5 -5 10 0M${60 + eyeGap - 5} ${y}q5 -5 10 0`} />
      <circle cx={60 - eyeGap - 8} cy={y + 9} r={4.5} fill={CHEEK} stroke="none" />
      <circle cx={60 + eyeGap + 8} cy={y + 9} r={4.5} fill={CHEEK} stroke="none" />
      {smile && <path d={`M54 ${y + 14}q6 5 12 0`} strokeWidth={2.6} />}
    </g>
  );
}

const ART: Record<Exclude<Animal, keyof typeof ANIMAL_PICTURES>, { bg: string; draw: ReactNode }> = {
  dog: {
    bg: '#dcebf8',
    draw: (
      <>
        <ellipse cx="60" cy="66" rx="30" ry="29" fill="#ecd3b2" stroke={INK} strokeWidth={3} />
        <path d="M33 44c-12 2-14 26-6 34 6 5 11-6 11-16Z" fill="#b98a62" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d="M87 44c12 2 14 26 6 34-6 5-11-6-11-16Z" fill="#b98a62" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <Face y={62} smile={false} />
        <ellipse cx="60" cy="76" rx="11" ry="8" fill="#f8ead8" />
        <ellipse cx="60" cy="73" rx="5" ry="3.6" fill={INK} />
        <path d="M55 80q5 4 10 0" fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      </>
    ),
  },
  fox: {
    bg: '#ddf1e4',
    draw: (
      <>
        <path d="M31 54 30 22 54 40ZM89 54 90 22 66 40Z" fill="#ef9f55" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d="M34 48 33 30 48 41ZM86 48 87 30 72 41Z" fill="#fff4e2" />
        <path d="M28 56c0-14 14-22 32-22s32 8 32 22c0 16-14 32-32 34C42 88 28 72 28 56Z" fill="#ef9f55" stroke={INK} strokeWidth={3} />
        <path d="M34 66c8 0 14 6 26 22 12-16 18-22 26-22-4 14-14 24-26 24S38 80 34 66Z" fill="#fff4e2" />
        <Face y={60} smile={false} />
        <ellipse cx="60" cy="82" rx="4.5" ry="3.4" fill={INK} />
      </>
    ),
  },
  owl: {
    bg: '#e4eef7',
    draw: (
      <>
        <path d="M34 44 30 24 48 36ZM86 44 90 24 72 36Z" fill="#b78f6a" stroke={INK} strokeWidth={3} strokeLinejoin="round" />
        <path d="M28 64c0-20 14-32 32-32s32 12 32 32-14 32-32 32-32-12-32-32Z" fill="#b78f6a" stroke={INK} strokeWidth={3} />
        <circle cx="46" cy="60" r="13" fill="#fff4e2" stroke={INK} strokeWidth={2.6} />
        <circle cx="74" cy="60" r="13" fill="#fff4e2" stroke={INK} strokeWidth={2.6} />
        <path d="M41 61q5 -5 10 0M69 61q5 -5 10 0" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <path d="M55 70h10l-5 8z" fill="#f4b183" stroke={INK} strokeWidth={2} strokeLinejoin="round" />
        <path d="M44 84q4 3 8 0M56 86q4 3 8 0M68 84q4 3 8 0" fill="none" stroke="#8c6a4a" strokeWidth={2.2} strokeLinecap="round" />
      </>
    ),
  },
  frog: {
    bg: '#fff0d9',
    draw: (
      <>
        <circle cx="42" cy="44" r="13" fill="#9fd6ae" stroke={INK} strokeWidth={3} />
        <circle cx="78" cy="44" r="13" fill="#9fd6ae" stroke={INK} strokeWidth={3} />
        <ellipse cx="60" cy="70" rx="36" ry="25" fill="#9fd6ae" stroke={INK} strokeWidth={3} />
        <path d="M37 45q5 -5 10 0M73 45q5 -5 10 0" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
        <circle cx="34" cy="72" r="5" fill={CHEEK} />
        <circle cx="86" cy="72" r="5" fill={CHEEK} />
        <path d="M44 74q16 12 32 0" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
      </>
    ),
  },
};

export function AnimalAvatar({ animal, className = 'h-16 w-16' }: { animal: Animal; className?: string }) {
  if (animal in ANIMAL_PICTURES) {
    const { src, bg } = ANIMAL_PICTURES[animal as keyof typeof ANIMAL_PICTURES];
    return (
      <span aria-hidden className={`grid place-items-center overflow-hidden rounded-full ${className}`} style={{ background: bg }}>
        <img src={src} alt="" draggable={false} className="h-[76%] w-[76%] object-contain" />
      </span>
    );
  }
  const { bg, draw } = ART[animal as keyof typeof ART];
  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <circle cx="60" cy="60" r="60" fill={bg} />
      {draw}
    </svg>
  );
}
