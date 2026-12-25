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
    <div ref={rowRef} role="img" aria-label={`${earned} of ${total} stars`} className="flex justify-center gap-[clamp(0.375rem,1.7vw,1.25rem)]">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className="block">
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            className={`size-[clamp(1.875rem,6vmin,2.875rem)] ${i < earned ? 'fill-[#f2bc45] stroke-[#a8761a]' : 'fill-white stroke-[#cdbfa9]'}`}
            strokeWidth="1.4"
            strokeLinejoin="round"
          >
            <path d="M12 1.8l3 6.4 7 .9-5.1 4.8 1.3 6.9L12 17.4l-6.2 3.4 1.3-6.9L2 9.1l7-.9z" />
          </svg>
        </span>
      ))}
    </div>
  );
}
