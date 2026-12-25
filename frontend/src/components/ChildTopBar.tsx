/**
 * The top bar on every child screen: the child's picture, name and star
 * total, always in the same place.
 *
 *   [start: hold-for-home]  (avatar) Adam  ★ 12      [center]      [end]
 *
 * - `greeting` turns the name into "Hi Adam!" (home screen).
 * - `start` / `end` hold the adult-only hold buttons or a quick switch.
 * - `title`: a centred title instead of the picture, name and stars (Talk).
 * - `avatarOnly`: just the picture (the Talk board on a phone, where the
 *   width is needed for Speak and Clear).
 * - Fixed height per screen size (shorter on phones), so nothing below it
 *   ever moves. Extra space above it for a phone's status bar / notch.
 */
import type { ReactNode } from 'react';
import { useProfile } from '../app/ProfileProvider';
import { StarTotal } from '../features/rewards/StarTotal';
import { ChildAvatar } from './ChildAvatar';

interface Props {
  start?: ReactNode;
  center?: ReactNode;
  end?: ReactNode;
  title?: string;
  greeting?: boolean;
  avatarOnly?: boolean;
}

export function ChildTopBar({ start, center, end, title, greeting = false, avatarOnly = false }: Props) {
  const { student, starTotal } = useProfile().bundle;
  if (title) {
    return (
      <header className="child-gutter safe-top grid h-24 shrink-0 grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-4">
        <div>{start}</div>
        <h1 className="truncate text-3xl font-extrabold">{title}</h1>
        <div className="justify-self-end">{end}</div>
      </header>
    );
  }
  return (
    <header className="child-gutter safe-top flex h-24 shrink-0 items-center gap-4 stacked:h-20 stacked:gap-2 compact:h-[4.5rem] compact:gap-3">
      {start}
      <div className="flex min-w-0 items-center gap-3 stacked:gap-2">
        <ChildAvatar id={student.id} avatarUrl={student.avatarUrl} animal={student.avatarAnimal} className="h-16 w-16 shadow-soft stacked:h-12 stacked:w-12 compact:h-12 compact:w-12" />
        {!avatarOnly && (
          <>
            <span className="min-w-0 truncate text-3xl font-extrabold stacked:text-[clamp(1.125rem,5.5vw,1.5rem)] compact:text-2xl">
              {greeting ? (
                <>
                  {/* The smallest phones (< 360 px) show just the name, so it is never cut off. */}
                  <span className="max-[22.49rem]:hidden">Hi </span>
                  {student.name}
                  <span className="max-[22.49rem]:hidden">!</span>
                </>
              ) : (
                student.name
              )}
            </span>
            {starTotal !== undefined && <StarTotal count={starTotal} />}
          </>
        )}
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-center">{center}</div>
      {end}
    </header>
  );
}
