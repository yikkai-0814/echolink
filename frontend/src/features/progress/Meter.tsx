/**
 * A thin horizontal meter: one hue (accent) on a light track of the same
 * hue, value printed next to it by the caller. Optional tick for a target
 * (the child's mastery threshold). The bar itself is decoration for screen
 * readers: the number beside it carries the value.
 */
import { meterWidth } from './progressFormat';

interface Props {
  value: number;
  max?: number;
  /** Position of a target tick, same scale as value (e.g. 0.8). */
  target?: number;
  /** Hover text, e.g. "apple: 3 of 3 first try (100%)". */
  title: string;
}

export function Meter({ value, max = 1, target, title }: Props) {
  return (
    <div className="relative h-2 w-full min-w-12 rounded-full bg-calm-sky sm:min-w-24" title={title} aria-hidden>
      <div className="h-full rounded-full bg-calm-accent" style={{ width: `${meterWidth(value, max)}%` }} />
      {target !== undefined && (
        <div className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-calm-ink" style={{ left: `calc(${meterWidth(target, max)}% - 1px)` }} />
      )}
    </div>
  );
}
