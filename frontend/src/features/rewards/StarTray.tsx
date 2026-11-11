/**
 * Stars earned in THIS session, on the learning screen. Labelled "This
 * session" and drawn differently from the star total in the top bar (white
 * with an outline instead of a filled pill), so the two are never confused.
 * The newest star bounces once (no sparkle, no sound of its own).
 * Fixed width, so the count changing never shifts the layout.
 */
import { StarIcon } from '../../components/icons';

export function StarTray({ count }: { count: number }) {
  return (
    <div
      role="img"
      aria-label={`${count} stars this session`}
      className="flex h-20 min-w-40 shrink-0 flex-col items-center justify-center rounded-tile border-2 border-calm-star/60 bg-calm-surface px-4 stacked:h-16 stacked:min-w-0 stacked:px-3 compact:h-16 compact:min-w-32"
    >
      <span className="text-sm font-bold uppercase tracking-wide text-calm-muted stacked:text-[0.6875rem] compact:text-xs">This session</span>
      <span className="flex items-center gap-2">
        <span key={count} className={count > 0 ? 'animate-calm-bounce' : ''}>
          <StarIcon className="h-8 w-8 text-calm-star" />
        </span>
        <span className="w-8 text-2xl font-extrabold tabular-nums">{count}</span>
      </span>
    </div>
  );
}
