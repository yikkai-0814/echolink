/**
 * The "All done" screen: a clear, calm end to every session.
 * Echo the mascot, the stars earned (shown once, no confetti), and one way
 * forward: Home. "All done!" is spoken once from the voice pack.
 */
import { useEffect } from 'react';
import { Mascot } from '../../components/Mascot';
import { CalmButton } from '../../components/CalmButton';
import { StarIcon, HomeIcon } from '../../components/icons';

interface Props {
  stars: number;
  onHome(): void;
  speak(): void;
}

export function AllDone({ stars, onHome, speak }: Props) {
  // Speak once when the screen appears. (In dev, React StrictMode runs this
  // twice; the audio service's single voice channel keeps it to one phrase.)
  useEffect(() => speak(), [speak]);

  return (
    <div className="flex min-h-full flex-col items-center justify-center gap-8 px-6 py-10">
      <div className="animate-calm-appear">
        <Mascot size={200} />
      </div>
      <h1 className="text-5xl font-bold">All done!</h1>
      <div className="flex max-w-xl flex-wrap justify-center gap-3" aria-label={`${stars} stars`}>
        {Array.from({ length: stars }, (_, i) => (
          <span key={i} className="animate-calm-appear" style={{ animationDelay: `${i * 120}ms` }}>
            <StarIcon className="h-14 w-14 text-calm-star" />
          </span>
        ))}
      </div>
      <CalmButton variant="soft" onTap={onHome} className="flex items-center gap-3 px-10 py-4 text-2xl!" label="Home">
        <HomeIcon className="h-9 w-9" />
        Home
      </CalmButton>
    </div>
  );
}
