/**
 * The child's star total (all sessions), in the child top bar.
 * A calm, fixed-width pill: no animation, so it never draws attention away
 * from the task. The count comes from the server (child bundle).
 */
import { StarIcon } from '../../components/icons';

export function StarTotal({ count }: { count: number }) {
  return (
    <div role="img" aria-label={`${count} stars in total`} className="flex h-14 min-w-28 shrink-0 items-center justify-center gap-2 rounded-full bg-calm-butter px-4 shadow-soft stacked:h-11 stacked:min-w-0 stacked:gap-1.5 stacked:px-3 compact:h-12 compact:min-w-20">
      <StarIcon className="h-8 w-8 text-calm-star stacked:h-6 stacked:w-6" />
      <span className="text-2xl font-extrabold tabular-nums stacked:text-xl">{count}</span>
    </div>
  );
}
