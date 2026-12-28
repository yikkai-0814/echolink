/**
 * One star per question of this session, at the top of the learning screen.
 * They fill from left to right, so the child sees how much is done and how
 * much is left. A star earned floats here from the card (celebrate.ts).
 * Every star is always drawn, so the row never moves.
 */
import type { Ref } from 'react';

interface Props {
  total: number;
  earned: number;
  rowRef?: Ref<HTMLDivElement>;
}

export function StarRow({ total, earned, rowRef }: Props) {
  return (
    <div ref={rowRef} role="img" aria-label={`${earned} of ${total} stars`} className="flex justify-center gap-[clamp(0.375rem,1.2vw,0.875rem)]">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="block">
          <svg
            viewBox="0 0 32 32"
            aria-hidden
            className={`size-[clamp(1.875rem,6.1vmin,3.125rem)] max-[22.5rem]:size-5 ${i < earned ? 'fill-[#f2bc45] stroke-[#a8761a]' : 'fill-white stroke-[#cdbfa9]'}`}
            strokeWidth="1.8"
            strokeLinejoin="round"
          >
            <path d="M16 3l4 8.5 9 1.2-6.6 6.3 1.7 9.2L16 23.7l-8.1 4.5 1.7-9.2L3 12.7l9-1.2z" />
          </svg>
        </span>
      ))}
    </div>
  );
}
