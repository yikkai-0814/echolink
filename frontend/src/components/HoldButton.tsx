/**
 * An "adult" button on child screens (Home, Log out). A tap does nothing:
 * it only fires after being HELD for `holdMs` (1.2 s), so a child tapping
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
 * Look (the same for Home and Log out): a calm outlined pill with an icon
 * and its label ("Hold to log out"), 48 px tall inside a 64 px touch area,
 * in a neutral colour so it reads as an adult control, not a game button.
 * While held, a thick ring fills around the icon and the label says
 * "Keep holding…". On phones only the icon shows (the top bar needs the
 * width); the hint bubble and the accessible name still say what it is.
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
  holdMs?: number;
}

export function HoldButton({ onHold, label, hint = label, icon, align = 'start', holdMs = HOLD_MS }: Props) {
  // Phones (stacked / compact): the icon only, so the top bar fits.
  const showLabel = useChildLayout().layout === 'wide';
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
        // 64 px touch area around a 48 px outlined pill
        className="group inline-flex min-h-touch min-w-touch items-center justify-center rounded-full"
      >
        <span
          className={`inline-flex h-12 items-center rounded-full border-2 text-base font-bold text-calm-muted transition-colors ${
            showLabel ? 'gap-2 pr-4 pl-1' : 'w-12 justify-center'
          } ${holding ? 'border-calm-accent/60 bg-calm-sky' : 'border-calm-muted/40 bg-calm-surface/90'}`}
        >
          <span className="relative grid h-10 w-10 shrink-0 place-items-center">
            <svg viewBox="0 0 48 48" aria-hidden className="absolute inset-0 h-full w-full -rotate-90">
              <circle cx="24" cy="24" r="21" fill="none" strokeWidth="6" className="stroke-calm-line" style={{ opacity: holding ? 1 : 0 }} />
              <circle
                ref={ringRef}
                data-testid="hold-ring"
                cx="24"
                cy="24"
                r="21"
                fill="none"
                strokeWidth="6"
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
        className={`pointer-events-none absolute top-full z-20 mt-1 whitespace-nowrap ${align === 'end' ? 'right-0' : 'left-0'}`}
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
