/**
 * The calm background scene: soft rolling hills, a gentle sun, a few clouds
 * and two simple trees. Original, static, decoration only.
 *
 * Rules (low sensory load):
 * - Only at the EDGES, in space that holds nothing else, so it is never
 *   behind a tile, a picture or any text and cannot change any text's
 *   contrast:
 *     SceneBand   a strip reserved along the bottom of the screen
 *                 (the page keeps padding of the same height, --scene-h)
 *     HomeClouds  in the empty middle of the home screen's top bar
 * - Pale tints of the existing palette, clearly visible but calm. Measured
 *   contrast against the cream page (#fff8ef):
 *     home:  clouds 1.37, sun 1.43, back hill 1.34, front hill 1.48,
 *            leaves 1.59, trunks 1.51 (all 1.3-1.6:1)
 *     login: clouds 1.33, sun 1.32, back hill 1.32, front hill 1.37,
 *            leaves 1.48, trunks 1.42 (all 1.3-1.5:1, a little lighter)
 * - Plain shapes: no outlines, no pattern, no fine detail, no animation.
 * - Everything is sized from the band's height (container query units), so
 *   the scene scales with the screen at every size.
 * - Home: the child's "Background pictures" setting turns it off. Login: no
 *   child is chosen yet, so it is always shown (the lighter tone).
 */

type Tone = 'home' | 'login';

const PALETTE: Record<Tone, { cloud: string; sun: string; hillBack: string; hillFront: string; leaf: string; trunk: string }> = {
  home: { cloud: '#c4d9ed', sun: '#f3cf72', hillBack: '#c3e0c9', hillFront: '#b2d8bb', leaf: '#a8d2b1', trunk: '#e2c9a9' },
  login: { cloud: '#c8dcee', sun: '#f5d886', hillBack: '#c6e1cc', hillFront: '#bfdfc7', leaf: '#b3d8bc', trunk: '#e6d0b4' },
};

/** A few soft clouds for an empty top-bar middle. Scales to the space it gets. */
export function HomeClouds({ tone = 'home' }: { tone?: Tone }) {
  const c = PALETTE[tone].cloud;
  return (
    <svg data-background viewBox="0 0 360 64" preserveAspectRatio="xMidYMid meet" className="pointer-events-none h-16 w-full max-w-md" aria-hidden>
      <g fill={c}>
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

function Cloud({ fill, left, bottom, size }: { fill: string; left: string; bottom: string; size: string }) {
  return (
    <svg viewBox="0 0 100 44" className="absolute" style={{ left, bottom, height: size, width: 'auto', aspectRatio: '100 / 44' }} aria-hidden>
      <g fill={fill}>
        <ellipse cx="50" cy="32" rx="44" ry="12" />
        <circle cx="36" cy="24" r="15" />
        <circle cx="60" cy="20" r="18" />
      </g>
    </svg>
  );
}

function Tree({ leaf, trunk, left, size }: { leaf: string; trunk: string; left: string; size: string }) {
  return (
    <svg viewBox="0 0 40 60" className="absolute" style={{ left, bottom: '22cqh', height: size, width: 'auto', aspectRatio: '40 / 60' }} aria-hidden>
      <rect x="17" y="34" width="6" height="26" rx="3" fill={trunk} />
      <circle cx="20" cy="22" r="17" fill={leaf} />
    </svg>
  );
}

/**
 * The scene strip along the bottom. Place it in a `relative` parent whose
 * content keeps `--scene-h` of padding at the bottom, so nothing sits on it.
 */
export function SceneBand({ tone = 'home', className = '' }: { tone?: Tone; className?: string }) {
  const p = PALETTE[tone];
  return (
    <div data-background aria-hidden className={`pointer-events-none absolute inset-x-0 bottom-0 h-[var(--scene-h)] overflow-hidden [container-type:size] ${className}`}>
      {/* sky: sun and clouds first, so the hills overlap the sun */}
      <svg viewBox="0 0 40 40" className="absolute" style={{ left: '74%', bottom: '18cqh', height: '70cqh', width: 'auto', aspectRatio: '1' }}>
        <circle cx="20" cy="20" r="20" fill={p.sun} />
      </svg>
      <Cloud fill={p.cloud} left="16%" bottom="62cqh" size="34cqh" />
      <Cloud fill={p.cloud} left="52%" bottom="70cqh" size="26cqh" />
      {/* hills (stretch with the width) */}
      <svg viewBox="0 0 1200 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[62cqh] w-full">
        <path d="M0 100V48C180 14 380 18 560 40S940 12 1200 34V100Z" fill={p.hillBack} />
        <path d="M0 100V72C240 44 470 58 700 70S1060 50 1200 62V100Z" fill={p.hillFront} />
      </svg>
      <Tree leaf={p.leaf} trunk={p.trunk} left="5%" size="72cqh" />
      <Tree leaf={p.leaf} trunk={p.trunk} left="88%" size="58cqh" />
    </div>
  );
}
