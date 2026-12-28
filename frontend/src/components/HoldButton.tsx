/**
 * An "adult" button on child screens (Home, Log out). A tap does nothing:
 * it only fires after being HELD for `holdMs` (0.7 s), so a child tapping
 * around cannot leave a session or log out by accident.
 *
 * So adults can see how to use it:
 * - a ring around the button fills while it is held, and the action runs
 *   when the ring is full
 * - a short tap shows a small hint bubble, e.g. "Hold to go home"
 *
 * The ring is drawn from JavaScript, not a CSS transition, so it still fills
 * smoothly when the child's profile has animations off (theme.css switches
 * off all transitions there).
 *
 * Look: Home is a round white button with a house (`round`). Log out is a
 * white pill with its label ("Hold to log out"). While held, a ring fills
 * around the icon and the pill says "Keep holding…". In a landscape phone's
 * low top bar the pill shows its icon only; the hint bubble and the accessible
 * name still say what it is.
 *
 * Touch details: `touch-action: none` and pointer capture stop the browser
 * from cancelling the hold when the finger drifts. Sliding well off the
 * button cancels. Keyboard / switch access: hold Enter or Space.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { HOLD_MS, createHold, slidOff } from './holdGesture';
import { useChildLayout } from '../app/childLayout';

const HINT_MS = 2500;

interface Props {
  onHold: () => void;
  /** Accessible name and visible label, e.g. "Hold for home". */
  label: string;
  /** Shown in a bubble after a short tap. Defaults to `label`. */
  hint?: string;
  /** Drawn inside the ring (home or log-out icon). */
  icon: ReactNode;
  /** Which edge the hint bubble lines up with (use "end" near the right edge of the screen). */
  align?: 'start' | 'end';
  /** A round button with only the icon (Home). */
  round?: boolean;
  /** The bubble opens upwards (a button at the bottom of the screen). */
  hintAbove?: boolean;
  holdMs?: number;
}

export function HoldButton({ onHold, label, hint = label, icon, align = 'start', round = false, hintAbove = false, holdMs = HOLD_MS }: Props) {
  const { layout } = useChildLayout();
  const showLabel = !round && layout !== 'compact';
  const onHoldRef = useRef(onHold);
  onHoldRef.current = onHold;

  const ringRef = useRef<SVGCircleElement>(null);
  const raf = useRef<number | null>(null);
  const hintTimer = useRef<number | null>(null);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const [holding, setHolding] = useState(false);
  const [hintVisible, setHintVisible] = useState(false);

  const drawRing = (p: number) => {
    const c = ringRef.current;
    if (!c) return;
    c.style.strokeDashoffset = String(100 * (1 - p));
    c.style.opacity = p > 0 ? '1' : '0';
  };
  const stopRing = () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    drawRing(0);
  };

  const hold = useMemo(
    () =>
      createHold(holdMs, () => {
        stopRing();
        origin.current = null;
        setHolding(false);
        onHoldRef.current();
      }),
    [holdMs],
  );

  const begin = () => {
    if (!hold.start(performance.now())) return;
    setHolding(true);
    setHintVisible(false);
    const tick = () => {
      drawRing(hold.progress(performance.now()));
      raf.current = requestAnimationFrame(tick);
    };
    tick();
  };

  /** `released`: the finger / key was lifted (as opposed to cancelled). */
  const end = (released: boolean) => {
    origin.current = null;
    const tooEarly = hold.stop();
    stopRing();
    setHolding(false);
    if (tooEarly && released) {
      setHintVisible(true);
      if (hintTimer.current !== null) window.clearTimeout(hintTimer.current);
      hintTimer.current = window.setTimeout(() => setHintVisible(false), HINT_MS);
    }
  };

  useEffect(
    () => () => {
      hold.stop();
      if (raf.current !== null) cancelAnimationFrame(raf.current);
      if (hintTimer.current !== null) window.clearTimeout(hintTimer.current);
    },
    [hold],
  );

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (!e.isPrimary || e.button !== 0) return; // second finger / right click
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* not supported: the hold still works, only drifting off cancels it */
    }
    origin.current = { x: e.clientX, y: e.clientY };
    begin();
  };
  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const o = origin.current;
    if (o && slidOff(e.clientX - o.x, e.clientY - o.y)) end(false);
  };
  const isHoldKey = (e: KeyboardEvent) => e.key === 'Enter' || e.key === ' ';

  return (
    <span className="relative inline-flex">
      <button
        type="button"
        aria-label={label}
        title={hint}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={() => end(true)}
        onPointerCancel={() => end(false)}
        onLostPointerCapture={() => origin.current && end(false)}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (!isHoldKey(e)) return;
          e.preventDefault();
          if (!e.repeat) begin();
        }}
        onKeyUp={(e) => isHoldKey(e) && end(true)}
        onBlur={() => end(false)}
        style={{ touchAction: 'none' }}
        // At least a 64 px touch area around the visible button
        className="group inline-flex min-h-touch min-w-touch items-center justify-center rounded-full"
      >
        <span
          className={`inline-flex items-center rounded-full border-2 font-extrabold text-calm-ink transition-colors ${
            round
              ? 'size-18 justify-center stacked:size-14 compact:size-14'
              : showLabel
                ? 'h-14 gap-1.5 pr-6 pl-2 text-[1.1875rem] stacked:h-12 stacked:pr-4 stacked:pl-1 stacked:text-base'
                : 'size-12 justify-center'
          } ${holding ? 'border-calm-accent/60 bg-calm-sky' : 'border-[#d9cdbb] bg-calm-surface'}`}
        >
          <span className={`relative grid shrink-0 place-items-center ${round ? 'size-full' : 'size-10'}`}>
            <svg viewBox="0 0 48 48" aria-hidden className="absolute inset-0 h-full w-full -rotate-90">
              <circle cx="24" cy="24" r="21" fill="none" strokeWidth="5" className="stroke-calm-line" style={{ opacity: holding ? 1 : 0 }} />
              <circle
                ref={ringRef}
                data-testid="hold-ring"
                cx="24"
                cy="24"
                r="21"
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="100"
                className="stroke-calm-accent"
                style={{ strokeDashoffset: 100, opacity: 0 }}
              />
            </svg>
            {icon}
          </span>
          {showLabel && (
            // Both texts take the same space, so the pill never changes width.
            <span className="grid whitespace-nowrap">
              <span className={`[grid-area:1/1] ${holding ? 'invisible' : ''}`}>{label}</span>
              <span aria-hidden className={`[grid-area:1/1] ${holding ? '' : 'invisible'}`}>
                Keep holding…
              </span>
            </span>
          )}
        </span>
      </button>
      <span
        role="status"
        className={`pointer-events-none absolute z-20 whitespace-nowrap ${hintAbove ? 'bottom-full mb-1' : 'top-full mt-1'} ${align === 'end' ? 'right-0' : 'left-0'}`}
      >
        {hintVisible && (
          <span className="block animate-calm-appear rounded-xl bg-calm-ink px-3 py-2 text-sm font-semibold text-white shadow-soft">
            {hint}
          </span>
        )}
      </span>
    </span>
  );
}
