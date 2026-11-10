/**
 * The "All done" screen: a clear, calm end to every session.
 * The child top bar (with their star total), Echo the mascot, the stars
 * earned in this session (shown once, no confetti), and one way forward:
 * Home. "All done!" is spoken once from the voice pack.
 */
import { useEffect, type ReactNode } from 'react';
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
  // Speak once when the screen appears. (In dev, React StrictMode runs this
  // twice; the audio service's single voice channel keeps it to one phrase.)
  useEffect(() => speak(), [speak]);

  return (
    <div className="flex h-full flex-col">
      {top}
      <div className="child-gutter flex flex-1 flex-col items-center justify-center gap-6 pb-8">
        <div className="animate-calm-appear">
          <Mascot size={180} />
        </div>
        <h1 className="text-6xl font-extrabold">All done!</h1>
        <div className="flex flex-col items-center gap-2 rounded-big bg-calm-surface px-8 py-4 shadow-soft">
          <span className="text-lg font-bold uppercase tracking-wide text-calm-muted">This session</span>
          <div className="flex max-w-xl flex-wrap justify-center gap-3" role="img" aria-label={`${stars} stars this session`}>
            {Array.from({ length: stars }, (_, i) => (
              <span key={i} className="animate-calm-appear" style={{ animationDelay: `${i * 120}ms` }}>
                <StarIcon className="h-14 w-14 text-calm-star" />
              </span>
            ))}
          </div>
        </div>
        <CalmButton variant="soft" onTap={onHome} className="flex items-center gap-3 px-12 py-5 text-3xl! font-extrabold!" label="Home">
          <HomeIcon className="h-10 w-10" />
          Home
        </CalmButton>
      </div>
    </div>
  );
}
