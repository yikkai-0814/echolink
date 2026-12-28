/**
 * The "All done" screen: a clear, calm end to every session.
 * In the middle of the screen: the stars earned in this session, "All done, Adam!" and one
 * way forward: Home. "All done!" is spoken once from the voice pack. The
 * child's star total is on the home screen they go to next.
 */
import { useEffect, useRef } from 'react';
import { MeadowScene } from '../../components/MeadowScene';
import { OfflineChip } from '../../components/OfflineNotice';
import { useCalmTap } from '../../components/useCalmTap';
import { StarRow } from './StarRow';

interface Props {
  name: string;
  /** "Background pictures" setting: the meadow, or a plain page. */
  meadow: boolean;
  stars: number;
  onHome(): void;
  speak(): void;
}

export function AllDone({ name, meadow, stars, onHome, speak }: Props) {
  const home = useCalmTap(onHome);
  // Speak exactly once when the screen appears. `speak` gets a new identity
  // when the child's data reloads after the session is uploaded; without the
  // guard that re-ran this effect and "All done" was heard twice. (The ref
  // also covers React StrictMode's double effect run in development.)
  const spoken = useRef(false);
  useEffect(() => {
    if (spoken.current) return;
    spoken.current = true;
    speak();
  }, [speak]);

  return (
    <div className="child-gutter child-bottom relative isolate flex h-full flex-col items-center justify-center gap-[clamp(0.75rem,2.5vh,1.5rem)] pt-[max(1rem,env(safe-area-inset-top))] text-calm-ink">
      {meadow && <MeadowScene garden />}
      <OfflineChip className="absolute! top-[max(1rem,env(safe-area-inset-top))] right-4" />
      <StarRow total={stars} earned={stars} />
      <h1 className="max-w-full text-center text-[clamp(2.25rem,8vmin,3.5rem)] leading-tight font-extrabold [overflow-wrap:anywhere]">All done, {name}!</h1>
      <button
        type="button"
        {...home}
        className="mt-[clamp(0.25rem,2vh,1.25rem)] h-20 shrink-0 rounded-full bg-[#2f6b4a] px-14 text-3xl font-extrabold text-white shadow-soft compact:h-16 compact:text-2xl"
      >
        Home
      </button>
    </div>
  );
}
