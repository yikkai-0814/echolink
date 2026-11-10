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
 * Touch details: `touch-action: none` and pointer capture stop the browser
 * from cancelling the hold when the finger drifts. Sliding well off the
 * button cancels. Keyboard / switch access: hold Enter or Space.
 */
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { HOLD_MS, createHold, slidOff } from './holdGesture';

const HINT_MS = 2500;

interface Props {
  onHold: () => void;
  /** Accessible name, e.g. "Hold for home". Shown next to the ring when `showLabel`. */
  label: string;
  /** Shown in a bubble after a short tap. Defaults to `label`. */
  hint?: string;
  /** Drawn inside the ring. Without one, a small ring sits next to the label. */
  icon?: ReactNode;
  showLabel?: boolean;
  /** Which edge the hint bubble lines up with (use "end" near the right edge of the screen). */
  align?: 'start' | 'end';
  holdMs?: number;
}

export function HoldButton({ onHold, label, hint = label, icon, showLabel = false, align = 'start', holdMs = HOLD_MS }: Props) {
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

  const ringSize = icon ? 'h-14 w-14' : 'h-7 w-7';
  const ringStroke = icon ? 4 : 6;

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
        className={`inline-flex min-h-touch min-w-touch items-center justify-center gap-2 rounded-xl px-1 text-sm text-calm-muted ${
          holding ? 'bg-calm-sky/70' : ''
        }`}
      >
        <span className={`relative grid shrink-0 place-items-center ${ringSize}`}>
          <svg viewBox="0 0 48 48" aria-hidden className="absolute inset-0 h-full w-full -rotate-90">
            <circle cx="24" cy="24" r={24 - ringStroke / 2} fill="none" strokeWidth={ringStroke} className="stroke-calm-line" />
            <circle
              ref={ringRef}
              data-testid="hold-ring"
              cx="24"
              cy="24"
              r={24 - ringStroke / 2}
              fill="none"
              strokeWidth={ringStroke}
              strokeLinecap="round"
              pathLength={100}
              strokeDasharray="100"
              className="stroke-calm-accent"
              style={{ strokeDashoffset: 100, opacity: 0 }}
            />
          </svg>
          {icon}
        </span>
        {showLabel && <span className="pr-3">{label}</span>}
      </button>
      <span
        role="status"
        className={`pointer-events-none absolute top-full z-20 mt-2 whitespace-nowrap ${align === 'end' ? 'right-0' : 'left-0'}`}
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
