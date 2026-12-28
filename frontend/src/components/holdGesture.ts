/**
 * Press-and-hold logic for HoldButton, kept free of React so it can be unit
 * tested (see holdGesture.test.ts).
 *
 * A hold completes after `holdMs`. Letting go early is a "tap": nothing
 * happens, and HoldButton shows a hint that the button must be held.
 */

/** How long an adult must hold a HoldButton: short, but clearly longer than a child's tap. */
export const HOLD_MS = 700;

/** Sliding the finger this far away from where it started cancels the hold. */
export const SLIDE_OFF_PX = 40;

export interface Hold {
  /** Starts the hold. Ignored (returns false) if a hold is already running. */
  start(now: number): boolean;
  /** Stops the hold. Returns true if it was still running (let go too early). */
  stop(): boolean;
  /** 0..1, how far the current hold has got. 0 when not holding. */
  progress(now: number): number;
}

export function createHold(holdMs: number, onComplete: () => void): Hold {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let startedAt = 0;
  return {
    start(now) {
      if (timer !== null) return false;
      startedAt = now;
      timer = setTimeout(() => {
        timer = null;
        onComplete();
      }, holdMs);
      return true;
    },
    stop() {
      if (timer === null) return false;
      clearTimeout(timer);
      timer = null;
      return true;
    },
    progress(now) {
      if (timer === null) return 0;
      return Math.min(1, Math.max(0, (now - startedAt) / holdMs));
    },
  };
}

/** True when the pointer has slid far enough from its start to cancel. */
export function slidOff(dx: number, dy: number, limit = SLIDE_OFF_PX): boolean {
  return dx * dx + dy * dy > limit * limit;
}
