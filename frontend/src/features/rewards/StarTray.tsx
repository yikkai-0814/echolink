/**
 * Stars earned in this session, top right of the learning screen.
 * The newest star bounces once (no sparkle, no sound of its own).
 * Fixed width, so the count changing never shifts the layout.
 */
import { StarIcon } from '../../components/icons';

export function StarTray({ count }: { count: number }) {
  return (
    <div className="flex h-touch min-w-36 items-center justify-center gap-2 rounded-full bg-calm-butter px-4 shadow-soft" aria-label={`${count} stars`}>
      <span key={count} className={count > 0 ? 'animate-calm-bounce' : ''}>
        <StarIcon className="h-9 w-9 text-calm-star" />
      </span>
      <span className="w-8 text-2xl font-bold tabular-nums">{count}</span>
    </div>
  );
}
