/**
 * The top bar on every child screen: the child's picture, name and star
 * total, always in the same place.
 *
 *   [start: hold-for-home]  (avatar) Adam  ★ 12      [center]      [end]
 *
 * - `greeting`: the home screen. "Good morning, Adam!" and "What do you want
 *   to do?" in a big light pill on the left, the star total on the right. Tapping the
 *   pill says the greeting, tapping the stars says how many; each bounces once.
 * - `start` / `end` hold the adult-only hold buttons or a quick switch.
 * - `title`: a centred title instead of the picture, name and stars (Talk).
 * - `avatarOnly`: just the picture (the Talk board on a phone, where the
 *   width is needed for Speak and Clear).
 * - Without a connection it says so: a chip on the right, or a word under the
 *   picture with `avatarOnly` and on very narrow phones (home shows a banner instead).
 * - Fixed height per screen size (shorter on phones), so nothing below it
 *   ever moves. Extra space above it for a phone's status bar / notch.
 */
import { useState, type ReactNode } from 'react';
import { useProfile } from '../app/ProfileProvider';
import { StarTotal } from '../features/rewards/StarTotal';
import { ChildAvatar } from './ChildAvatar';
import { OfflineChip, OfflineTag } from './OfflineNotice';
import { greetingFor } from './greeting';
import { audioService } from '../services/audioService';
import { useCalmTap } from './useCalmTap';

interface Props {
  start?: ReactNode;
  center?: ReactNode;
  end?: ReactNode;
  title?: string;
  greeting?: boolean;
  avatarOnly?: boolean;
}

/** A picture that bounces once and speaks (at the child's volume) when tapped. */
function TapToSay({ say, label, className, children }: { say: string; label: string; className: string; children: ReactNode }) {
  const [taps, setTaps] = useState(0);
  const tap = useCalmTap(() => {
    audioService.unlock();
    setTaps((n) => n + 1);
    void audioService.say({ url: null, text: say }, 'en'); // the words on this screen are in English
  }, 1000);
  return (
    <button type="button" aria-label={label} {...tap} className={className}>
      <span key={taps} className={`block ${taps ? 'animate-calm-bounce' : ''}`}>
        {children}
      </span>
    </button>
  );
}

export function ChildTopBar({ start, center, end, title, greeting = false, avatarOnly = false }: Props) {
  const { student, starTotal } = useProfile().bundle;
  if (greeting) {
    const hello = greetingFor(new Date().getHours());
    return (
      <header className="child-gutter safe-top flex h-34 shrink-0 items-end justify-between gap-4 stacked:h-22 stacked:gap-2 compact:h-18 compact:items-center">
        <div className="relative flex h-26 min-w-0 items-center gap-5 rounded-full bg-[#fffdf8] pr-8.5 pl-2 stacked:h-16 stacked:gap-2.5 stacked:pr-5 stacked:pl-1.5 compact:h-14 compact:gap-3 compact:pr-6 compact:pl-1.5">
          {/* The whole pill can be tapped, not only the picture. */}
          <TapToSay say={`${hello}, ${student.name}!`} label="Say hello" className="shrink-0 rounded-full after:absolute after:inset-0 after:rounded-full">
            <ChildAvatar id={student.id} avatarUrl={student.avatarUrl} animal={student.avatarAnimal} className="size-22 stacked:size-13 compact:size-11" />
          </TapToSay>
          <div className="min-w-0">
            <h1 className="truncate text-[2.125rem] leading-[1.15] font-extrabold stacked:text-[clamp(1rem,4.8vw,1.375rem)] stacked:whitespace-normal compact:text-2xl">
              {hello}, <span className="stacked:block stacked:truncate">{student.name}!</span>
            </h1>
            <p className="truncate text-[1.3125rem] font-bold text-calm-muted stacked:hidden compact:hidden">What do you want to do?</p>
          </div>
        </div>
        <div className="flex h-26 shrink-0 items-center gap-3 stacked:h-16 compact:h-14">
          {starTotal !== undefined && (
            <TapToSay say={starTotal === 1 ? '1 star' : `${starTotal} stars`} label={starTotal === 1 ? 'Say 1 star' : `Say ${starTotal} stars`} className="flex min-h-touch items-center rounded-full">
              <StarTotal count={starTotal} />
            </TapToSay>
          )}
          {end}
        </div>
      </header>
    );
  }
  if (title) {
    return (
      <header className="child-gutter safe-top grid h-26 shrink-0 grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-4">
        <div>{start}</div>
        <h1 className="truncate text-[1.875rem] font-extrabold">{title}</h1>
        <div className="justify-self-end">{end ?? <OfflineChip />}</div>
      </header>
    );
  }
  return (
    <header className="child-gutter safe-top flex h-26 shrink-0 items-center gap-4 stacked:h-20 stacked:gap-2 compact:h-[4.5rem] compact:gap-3">
      {start}
      <div className="flex min-w-0 items-center gap-3 stacked:gap-2">
        <div className="relative shrink-0">
          <ChildAvatar id={student.id} avatarUrl={student.avatarUrl} animal={student.avatarAnimal} className="h-16 w-16 shadow-soft stacked:h-12 stacked:w-12 compact:h-12 compact:w-12" />
          <OfflineTag className={avatarOnly ? '' : 'min-[22.5rem]:hidden'} />
        </div>
        {!avatarOnly && (
          <>
            <span className="min-w-0 truncate text-3xl font-extrabold stacked:text-[clamp(1.125rem,5.5vw,1.5rem)] compact:text-2xl">{student.name}</span>
            {starTotal !== undefined && <StarTotal count={starTotal} />}
          </>
        )}
      </div>
      <div className="flex min-w-0 flex-1 items-center justify-center">{center}</div>
      {!avatarOnly && <OfflineChip className="max-[22.5rem]:hidden" />}
      {end}
    </header>
  );
}
