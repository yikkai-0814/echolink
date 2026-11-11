/**
 * The reward after a correct answer (the card's glow ring and check mark are
 * drawn by CardTile; this file moves the star):
 *
 *   one star floats from the tapped card to the "This session" counter,
 *   the counter does one small pop when it arrives and only then counts up.
 *
 * Calm by design: one star, one path, played once, under 800 ms in total
 * (STAR_FLIGHT_MS + COUNTER_POP_MS), well inside the pause before the next
 * question (SUCCESS_PAUSE_MS), so it never delays the session. No confetti,
 * flashing, spinning, shaking or looping.
 *
 * With animations off (the child's profile) or "reduce motion" (the device),
 * nothing moves: the counter updates at once. The Web Animations API is used,
 * and it is not switched off by the CSS rules in theme.css, so this checks
 * the two settings itself.
 */

export const STAR_FLIGHT_MS = 600;
export const COUNTER_POP_MS = 180;

/** Animations allowed by the child's profile and the device? */
export function motionAllowed(): boolean {
  if (typeof window === 'undefined') return false;
  if (document.documentElement.dataset.animations === 'off') return false;
  return !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

const STAR_SVG =
  '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" fill="var(--color-calm-star)" stroke="var(--color-calm-star-edge)" stroke-width="1.2" stroke-linejoin="round"><path d="M12 2.8l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 16.8l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';

interface Options {
  /** The tapped card (where the star starts). */
  from?: Element | null;
  /** The "This session" counter (where it lands). */
  to?: Element | null;
  motion?: boolean;
  /** Count the star (called once: on arrival, or at once without motion). */
  onCount(): void;
}

export function celebrate({ from, to, motion = motionAllowed(), onCount }: Options): void {
  if (!motion || !from || !to || typeof (to as HTMLElement).animate !== 'function') {
    onCount();
    return;
  }
  const a = from.getBoundingClientRect();
  // Land on the counter's own star icon, not over its number.
  const b = (to.querySelector('svg') ?? to).getBoundingClientRect();
  const size = Math.max(32, Math.min(64, a.width * 0.35));
  const star = document.createElement('div');
  star.dataset.rewardStar = '';
  star.setAttribute('aria-hidden', 'true');
  star.innerHTML = STAR_SVG;
  Object.assign(star.style, {
    position: 'fixed',
    left: '0px',
    top: '0px',
    width: `${size}px`,
    height: `${size}px`,
    pointerEvents: 'none',
    zIndex: '50',
  });
  document.body.append(star);

  const x0 = a.left + a.width / 2 - size / 2;
  const y0 = a.top + a.height * 0.35 - size / 2;
  const x1 = b.left + b.width / 2 - size / 2;
  const y1 = b.top + b.height / 2 - size / 2;
  let done = false;
  const land = () => {
    if (done) return;
    done = true;
    star.remove();
    onCount();
    (to as HTMLElement).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], {
      duration: COUNTER_POP_MS,
      easing: 'ease-out',
    });
  };
  const flight = star.animate(
    [
      { transform: `translate(${x0}px, ${y0}px) scale(1)`, opacity: 1 },
      { transform: `translate(${x1}px, ${y1}px) scale(0.55)`, opacity: 0.9 },
    ],
    { duration: STAR_FLIGHT_MS, easing: 'cubic-bezier(0.3, 0.7, 0.4, 1)', fill: 'forwards' },
  );
  flight.onfinish = land;
  flight.oncancel = land;
  // Safety net: the star always counts, even if the animation never finishes.
  window.setTimeout(land, STAR_FLIGHT_MS + 100);
}
