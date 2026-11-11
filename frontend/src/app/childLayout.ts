/**
 * Screen-size layouts for the child screens. Each screen size gets ONE fixed
 * arrangement, so cards never move while the child uses it; only a rotation
 * or a window resize can change it.
 *
 *   wide     tablets, laptops, desktops, smartboards (the original layout)
 *   stacked  portrait phones (and any window narrower than 30rem)
 *   compact  landscape phones and other short windows (e.g. 200% zoom)
 *
 * The same media queries are used by CSS (the `stacked:` and `compact:`
 * variants in theme.css) and by JavaScript (useChildLayout), so the two can
 * never disagree. theme.css must repeat these strings exactly; a test checks.
 */
import { useSyncExternalStore } from 'react';

export type ChildLayout = 'wide' | 'stacked' | 'compact';

export const STACKED_QUERY = '(max-width: 29.99rem), (max-width: 44.99rem) and (orientation: portrait)';
export const COMPACT_QUERY = '(max-height: 33.74rem) and (min-width: 30rem) and (orientation: landscape)';

/** The layout for a viewport, as the media queries above decide it (16 px = 1rem). */
export function layoutFor(width: number, height: number): ChildLayout {
  const portrait = height >= width;
  if (width < 480 || (width < 720 && portrait)) return 'stacked';
  if (height < 540 && width >= 480 && !portrait) return 'compact';
  return 'wide';
}

export interface Viewport {
  layout: ChildLayout;
  width: number;
  height: number;
}

function snapshot(): string {
  if (typeof window === 'undefined') return 'wide|1280|800';
  const layout: ChildLayout = window.matchMedia(STACKED_QUERY).matches ? 'stacked' : window.matchMedia(COMPACT_QUERY).matches ? 'compact' : 'wide';
  return `${layout}|${window.innerWidth}|${window.innerHeight}`;
}

function subscribe(onChange: () => void) {
  window.addEventListener('resize', onChange);
  window.addEventListener('orientationchange', onChange);
  return () => {
    window.removeEventListener('resize', onChange);
    window.removeEventListener('orientationchange', onChange);
  };
}

/** The current child layout and viewport size; re-renders on rotate / resize only. */
export function useChildLayout(): Viewport {
  const [layout, w, h] = useSyncExternalStore(subscribe, snapshot, snapshot).split('|');
  return { layout: layout as ChildLayout, width: Number(w), height: Number(h) };
}
