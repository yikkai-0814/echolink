/**
 * Touch handling for children (Usability, Proposal Section 2):
 *
 * 1. Respond to the FIRST tap instantly: we act on `pointerdown` (finger
 *    touches the glass) instead of `click` (fires after the finger lifts, and
 *    on some tablets after an extra delay).
 * 2. Ignore repeat taps within 300 ms, so an accidental double tap or a
 *    "bouncy" finger only counts once.
 *
 * Keyboard (Enter / Space) also works, for switch-access devices.
 */
import { useMemo, useRef, type KeyboardEvent, type PointerEvent } from 'react';

export const REPEAT_TAP_GUARD_MS = 300;

/**
 * Pure helper (unit-testable): returns a function that answers "should this
 * tap count?" for a timestamp in milliseconds.
 */
export function createTapGuard(guardMs = REPEAT_TAP_GUARD_MS) {
  let lastAccepted = -Infinity;
  return (now: number): boolean => {
    if (now - lastAccepted < guardMs) return false;
    lastAccepted = now;
    return true;
  };
}

type TapEvent = PointerEvent<HTMLElement> | KeyboardEvent<HTMLElement>;

/** Spread the returned props onto any element: <div {...useCalmTap(onTap)} /> */
export function useCalmTap(onTap: (e: TapEvent) => void, guardMs = REPEAT_TAP_GUARD_MS) {
  const handlerRef = useRef(onTap);
  handlerRef.current = onTap;
  const guardRef = useRef(createTapGuard(guardMs));

  return useMemo(
    () => ({
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (!e.isPrimary || e.button !== 0) return; // ignore second fingers / right clicks
        if (guardRef.current(e.timeStamp || performance.now())) handlerRef.current(e);
      },
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        e.preventDefault();
        if (guardRef.current(performance.now())) handlerRef.current(e);
      },
    }),
    [],
  );
}
