/**
 * The "All done" screen: a clear, calm end to every session.
 * The child top bar (with their star total), Echo the mascot, the stars
 * earned in this session (shown once, no confetti), and one way forward:
 * Home. "All done!" is spoken once from the voice pack.
 * On a landscape phone the two halves sit side by side, so it all fits.
 */
import { useEffect, useRef, type ReactNode } from 'react';
import { Mascot } from '../../components/Mascot';
import { CalmButton } from '../../components/CalmButton';
import { StarIcon, HomeIcon } from '../../components/icons';

interface Props {
  stars: number;
  onHome(): void;
  speak(): void;
  /** The child top bar. */
  top: ReactNode;
}

export function AllDone({ stars, onHome, speak, top }: Props) {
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
    <div className="flex h-full flex-col">
      {top}
      <div className="child-gutter child-bottom flex min-h-0 flex-1 flex-col items-center justify-center gap-6 stacked:gap-4 compact:flex-row compact:gap-10">
        <div className="flex flex-col items-center gap-6 stacked:gap-4 compact:gap-2">
          <div className="animate-calm-appear">
            <Mascot size={180} className="size-[clamp(4.5rem,22vh,11.25rem)]" />
          </div>
          <h1 className="text-6xl font-extrabold stacked:text-5xl compact:text-4xl">All done!</h1>
        </div>
        <div className="flex flex-col items-center gap-6 stacked:gap-4 compact:gap-3">
          <div className="flex flex-col items-center gap-2 rounded-big bg-calm-surface px-8 py-4 shadow-soft stacked:px-5 compact:gap-1 compact:px-5 compact:py-2">
            <span className="text-lg font-bold uppercase tracking-wide text-calm-muted compact:text-sm">This session</span>
            <div className="flex max-w-xl flex-wrap justify-center gap-3 stacked:gap-2 compact:gap-2" role="img" aria-label={`${stars} stars this session`}>
              {Array.from({ length: stars }, (_, i) => (
                <span key={i} className="animate-calm-appear" style={{ animationDelay: `${i * 120}ms` }}>
                  <StarIcon className="size-[clamp(2.25rem,7vh,3.5rem)] text-calm-star" />
                </span>
              ))}
            </div>
          </div>
          <CalmButton variant="soft" onTap={onHome} className="flex items-center gap-3 px-12 py-5 text-3xl! font-extrabold! compact:px-8 compact:py-2 compact:text-2xl!" label="Home">
            <HomeIcon className="h-10 w-10 compact:h-8 compact:w-8" />
            Home
          </CalmButton>
        </div>
      </div>
    </div>
  );
}
