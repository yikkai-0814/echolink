/**
 * An "adult" button on child screens (e.g. Log out). It only fires after
 * being held for `holdMs`, so a child tapping around cannot trigger it by
 * accident. A thin bar shows the hold progress.
 */
import { useRef, useState, type ReactNode } from 'react';

export function HoldButton({ onHold, children, holdMs = 1200 }: { onHold: () => void; children: ReactNode; holdMs?: number }) {
  const timer = useRef<number | null>(null);
  const [holding, setHolding] = useState(false);

  const start = () => {
    setHolding(true);
    timer.current = window.setTimeout(() => {
      setHolding(false);
      onHold();
    }, holdMs);
  };
  const cancel = () => {
    setHolding(false);
    if (timer.current) window.clearTimeout(timer.current);
  };

  return (
    <button
      type="button"
      onPointerDown={start}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      className="relative min-h-touch overflow-hidden rounded-xl px-4 text-sm text-calm-muted"
    >
      {children}
      <span
        aria-hidden
        className="absolute bottom-0 left-0 h-1 rounded-full bg-calm-accent"
        style={{ width: holding ? '100%' : '0%', transition: holding ? `width ${holdMs}ms linear` : 'none' }}
      />
    </button>
  );
}
