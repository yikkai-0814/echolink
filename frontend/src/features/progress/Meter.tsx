/**
 * A horizontal meter, value printed next to it by the caller. Light blue,
 * and green once it reaches `target` (the child's mastery threshold), which
 * `tick` also marks with a line. The bar itself is decoration for screen
 * readers: the number beside it carries the value.
 */
import { meterWidth } from './progressFormat';

interface Props {
  value: number;
  max?: number;
  /** Same scale as value (e.g. 0.8). */
  target?: number;
  tick?: boolean;
  /** Hover text, e.g. "apple: 3 of 3 first try (100%)". */
  title: string;
}

export function Meter({ value, max = 1, target, tick = false, title }: Props) {
  const reached = target !== undefined && value >= target;
  return (
    <div className={`relative w-full min-w-12 rounded-full bg-track ${tick ? 'h-3.5' : 'h-2.5'}`} title={title} aria-hidden>
      <div className={`h-full rounded-full ${reached ? 'bg-reached' : 'bg-meter'}`} style={{ width: `${meterWidth(value, max)}%` }} />
      {tick && target !== undefined && (
        <div className="absolute -top-1 -bottom-1 w-0.5 bg-calm-ink" style={{ left: `calc(${meterWidth(target, max)}% - 1px)` }} />
      )}
    </div>
  );
}
