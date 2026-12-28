/**
 * "Waking up…": shown while the server starts, instead of an error. The sun
 * rises slowly over the meadow and five flowers open one by one, so a child
 * can see the wait go by without reading or counting (wakingSteps.ts).
 *
 * It keeps asking the server by itself. After a long wait it says "Ready!" for
 * a moment, then calls `onReady`. After a minute the teacher is told to check
 * the Wi-Fi and gets "Try again", which asks at once.
 * When the tablet itself has no connection, the teacher is told that instead.
 * No sound and no loops. With motion off the flowers are simply open, one more
 * at a time, and the sun changes place only together with them.
 */
import { useEffect, useRef, useState } from 'react';
import { CHECK_EVERY_MS, pause, waitForServer } from '../services/serverReady';
import { motionAllowed } from '../features/rewards/celebrate';
import { CalmButton } from './CalmButton';
import { SunriseScene } from './MeadowScene';
import { FLOWER_OPENS_AT, flowersOpen, showTryAgain, sunHeight } from './wakingSteps';

/** How long "Ready!" shows, and the shortest wait that gets it. */
const READY_MS = 1200;
const READY_AFTER_S = 5;

export function WakingUp({ onReady }: { onReady(): void }) {
  const [round, setRound] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [triedAt, setTriedAt] = useState<number | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [motion] = useState(motionAllowed);
  const startedAt = useRef(performance.now());
  const ready = useRef(onReady);
  ready.current = onReady;

  const waited = () => Math.floor((performance.now() - startedAt.current) / 1000);

  useEffect(() => {
    const timer = window.setInterval(() => setSeconds(waited()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const stop = new AbortController();
    void (async () => {
      // onReady normally replaces this screen. If its own request still fails, ask again.
      while (await waitForServer(stop.signal)) {
        if (waited() >= READY_AFTER_S) {
          setIsReady(true);
          await pause(READY_MS, stop.signal);
          if (stop.signal.aborted) return;
        }
        ready.current();
        await pause(CHECK_EVERY_MS, stop.signal);
        if (!stop.signal.aborted) setIsReady(false);
      }
    })();
    return () => stop.abort();
  }, [round]);

  const offline = navigator.onLine === false; // looked at again every second
  const slow = !isReady && showTryAgain(seconds, triedAt);

  return (
    <div className="child-gutter child-bottom relative isolate flex min-h-full flex-col items-center justify-between gap-4 pt-[clamp(1rem,9vh,5.5rem)] text-calm-ink">
      <SunriseScene sun={isReady ? 1 : sunHeight(seconds, motion)} open={isReady ? FLOWER_OPENS_AT.length : flowersOpen(seconds)} />
      <div role="status" className="text-center">
        <h1 className="text-[clamp(2rem,8vmin,3.75rem)] leading-tight font-extrabold">{isReady ? 'Ready!' : 'Waking up…'}</h1>
        <p className="mt-1 text-[clamp(1.125rem,3.9vmin,1.875rem)] font-bold">
          {isReady ? 'Let’s go.' : seconds >= 60 ? 'A little longer. Please wait.' : 'Watch the flowers open.'}
        </p>
      </div>
      <div className={`flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-[1.75rem] bg-[#fffdf8] px-6 py-3 text-center ${isReady ? 'invisible' : ''}`}>
        <p className="text-lg leading-snug font-bold stacked:text-base compact:text-base">
          <strong className="font-extrabold">For the teacher:</strong> {offline ? 'this tablet has no internet.' : slow ? 'this is slower than usual.' : 'EchoLink is starting.'}
          <br />
          {offline ? 'Each child needs Wi-Fi the first time on this tablet.' : slow ? 'Please check the Wi-Fi.' : 'This can take up to a minute.'}
        </p>
        {slow && (
          <CalmButton
            variant="quiet"
            onTap={() => {
              setTriedAt(seconds);
              setRound((n) => n + 1);
            }}
            className="rounded-full! border-2! border-[#d9cdbb]! bg-white! text-xl! font-extrabold! text-calm-ink!"
          >
            Try again
          </CalmButton>
        )}
      </div>
    </div>
  );
}
