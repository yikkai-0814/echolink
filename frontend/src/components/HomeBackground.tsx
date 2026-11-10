/**
 * The calm background scene on the child home screen ("Background pictures"
 * in the sensory settings, default on). Original, static, decoration only.
 *
 * Rules (low sensory load):
 * - Only at the EDGES, in space that holds nothing else, so it is never
 *   behind a tile or any text and cannot change any text's contrast:
 *     HomeClouds  in the empty middle of the top bar
 *     HomeHills   in a strip reserved under the Learn / Talk tiles
 * - Pale tints of the existing palette, about 1.1:1 against the cream page:
 *   clouds #e8f1f9 (sky) 1.08:1, hills #ecf5e9 / #e2f1e6 (mint) 1.06 / 1.11:1.
 * - Plain shapes: no outlines, no pattern, no fine detail, no animation.
 */

/** A few soft clouds. Scales to the space it gets, never wider than it. */
export function HomeClouds() {
  return (
    <svg data-background viewBox="0 0 360 64" preserveAspectRatio="xMidYMid meet" className="pointer-events-none h-16 w-full max-w-md" aria-hidden>
      <g fill="#e8f1f9">
        <ellipse cx="62" cy="38" rx="40" ry="14" />
        <circle cx="50" cy="30" r="15" />
        <circle cx="74" cy="27" r="18" />
        <ellipse cx="200" cy="24" rx="34" ry="11" />
        <circle cx="190" cy="18" r="12" />
        <circle cx="210" cy="16" r="14" />
        <ellipse cx="306" cy="42" rx="36" ry="12" />
        <circle cx="296" cy="35" r="13" />
        <circle cx="318" cy="33" r="15" />
      </g>
    </svg>
  );
}

/** Two soft rolling hills along the bottom edge (in the strip below the tiles). */
export function HomeHills({ className = '' }: { className?: string }) {
  return (
    <svg data-background viewBox="0 0 1200 56" preserveAspectRatio="none" className={`pointer-events-none ${className}`} aria-hidden>
      <path d="M0 56V26C200 4 420 8 600 24S1000 6 1200 22V56Z" fill="#ecf5e9" />
      <path d="M0 56V40C260 20 520 30 760 40S1100 26 1200 36V56Z" fill="#e2f1e6" />
    </svg>
  );
}
