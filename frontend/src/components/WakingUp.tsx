/**
 * "Waking up…": shown while the server starts, instead of an error. It keeps
 * asking the server by itself and calls `onReady` as soon as it answers;
 * "Try again" asks at once. The breathing sun stands still when motion is off.
 */
import { useEffect, useRef, useState } from 'react';
import { CHECK_EVERY_MS, pause, waitForServer } from '../services/serverReady';
import { CalmButton } from './CalmButton';
import { MeadowScene } from './MeadowScene';

export function WakingUp({ onReady }: { onReady(): void }) {
  const [round, setRound] = useState(0);
  const ready = useRef(onReady);
  ready.current = onReady;

  useEffect(() => {
    const stop = new AbortController();
    void (async () => {
      // onReady normally replaces this screen. If its own request still fails, ask again.
      while (await waitForServer(stop.signal)) {
        ready.current();
        await pause(CHECK_EVERY_MS, stop.signal);
      }
    })();
    return () => stop.abort();
  }, [round]);

  return (
    <div className="child-gutter child-bottom relative isolate flex min-h-full flex-col items-center gap-6 pt-[clamp(1rem,13vh,7rem)] text-calm-ink">
      <MeadowScene />
      <div role="status" className="flex flex-col items-center text-center">
        <div aria-hidden className="relative grid size-[clamp(6rem,30vh,15.5rem)] place-items-center">
          <span className="absolute inset-0 animate-calm-breathe rounded-full bg-[#fff0cb]" />
          <svg viewBox="0 0 100 100" className="relative size-3/5">
            <circle cx="50" cy="50" r="24" fill="#F4C766" />
            <path d="M50 8v10M50 82v10M8 50h10M82 50h10M20 20l7 7M73 73l7 7M80 20l-7 7M27 73l-7 7" stroke="#F4C766" strokeWidth="6" strokeLinecap="round" />
          </svg>
        </div>
        <h1 className="mt-[clamp(0.5rem,3vh,2rem)] text-[clamp(2rem,7vmin,3.375rem)] leading-tight font-extrabold">Waking up…</h1>
        <p className="mt-2 text-[clamp(1.125rem,3.6vmin,1.75rem)] font-bold">Almost ready. Please wait.</p>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-center gap-x-6 gap-y-3 rounded-[1.75rem] bg-[#fffdf8] px-6 py-4 stacked:text-center">
        <p className="text-lg leading-snug font-bold compact:text-base">
          <strong className="font-extrabold">For the teacher:</strong> this can take up to a minute.
          <br />
          If it stays here, check the Wi-Fi.
        </p>
        <CalmButton variant="quiet" onTap={() => setRound((n) => n + 1)} className="rounded-full! border-2! border-[#d9cdbb]! bg-white! text-xl! font-extrabold! text-calm-ink!">
          Try again
        </CalmButton>
      </div>
    </div>
  );
}
