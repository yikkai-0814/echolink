/**
 * The top bar on every child screen: the child's picture, name and star
 * total, always in the same place.
 *
 *   [start: hold-for-home]  (avatar) Adam  ★ 12      [center]      [end]
 *
 * - `greeting` turns the name into "Hi Adam!" (home screen).
 * - `start` / `end` hold the adult-only hold buttons or a quick switch.
 * - Fixed height, so nothing below it ever moves.
 */
import type { ReactNode } from 'react';
import { useProfile } from '../app/ProfileProvider';
import { StarTotal } from '../features/rewards/StarTotal';
import { ChildAvatar } from './ChildAvatar';

interface Props {
  start?: ReactNode;
  center?: ReactNode;
  end?: ReactNode;
  greeting?: boolean;
}

export function ChildTopBar({ start, center, end, greeting = false }: Props) {
  const { student, starTotal } = useProfile().bundle;
  return (
    <header className="child-gutter flex h-24 shrink-0 items-center gap-4">
      {start}
      <div className="flex min-w-0 items-center gap-3">
        <ChildAvatar id={student.id} avatarUrl={student.avatarUrl} className="h-16 w-16 shadow-soft" />
        <span className="truncate text-3xl font-extrabold">{greeting ? `Hi ${student.name}!` : student.name}</span>
        {starTotal !== undefined && <StarTotal count={starTotal} />}
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-center">{center}</div>
      {end}
    </header>
  );
}
