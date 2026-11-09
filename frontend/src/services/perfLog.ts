/**
 * Dev-only timing log (Performance: tap-to-feedback under 100 ms).
 *
 * Measures, for each tap on a card:
 *   tap -> audio   time from the finger touching the screen (pointerdown event
 *                  timestamp) to the moment the sound is started
 *   tap -> paint   time until the visual feedback has been painted
 *                  (two animation frames after the state change)
 *
 * Active in `npm run dev`, or in any build after running
 *   localStorage.setItem('echolink.perf', '1')
 * in the browser console (useful on the real tablet with the production build).
 * Results: console lines per tap, and `window.__echolinkTimings` with a
 * summary() that prints p50 / p95.
 */
const enabled = (() => {
  if (import.meta.env.DEV) return true;
  try {
    return localStorage.getItem('echolink.perf') === '1';
  } catch {
    return false;
  }
})();

interface Sample {
  label: string;
  tapToAudioMs?: number;
  tapToPaintMs?: number;
}

const samples: Sample[] = [];
let current: { label: string; tapAt: number; sample: Sample } | null = null;

function percentile(values: number[], p: number): number {
  if (values.length === 0) return NaN;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
}

function summary() {
  const audio = samples.flatMap((s) => (s.tapToAudioMs !== undefined ? [s.tapToAudioMs] : []));
  const paint = samples.flatMap((s) => (s.tapToPaintMs !== undefined ? [s.tapToPaintMs] : []));
  const fmt = (v: number) => (Number.isNaN(v) ? '-' : `${v.toFixed(1)} ms`);
  const result = {
    taps: samples.length,
    tapToAudio: { p50: fmt(percentile(audio, 50)), p95: fmt(percentile(audio, 95)) },
    tapToPaint: { p50: fmt(percentile(paint, 50)), p95: fmt(percentile(paint, 95)) },
  };
  console.table(result);
  return result;
}

if (enabled && typeof window !== 'undefined') {
  (window as unknown as { __echolinkTimings: unknown }).__echolinkTimings = { samples, summary };
}

export const perfLog = {
  enabled,

  /** Call at the start of a tap handler with the pointer event's timeStamp. */
  tap(label: string, eventTimeStamp: number) {
    if (!enabled) return;
    const sample: Sample = { label };
    samples.push(sample);
    current = { label, tapAt: eventTimeStamp, sample };
    // Paint: the frame after the next one is the first that shows the change.
    const tapAt = eventTimeStamp;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        sample.tapToPaintMs = performance.now() - tapAt;
        report(sample);
      }),
    );
  },

  /** Called by the audio service when a sound actually starts. */
  audioStarted() {
    if (!enabled || !current || current.sample.tapToAudioMs !== undefined) return;
    current.sample.tapToAudioMs = performance.now() - current.tapAt;
  },
};

function report(s: Sample) {
  const audio = s.tapToAudioMs !== undefined ? `${s.tapToAudioMs.toFixed(1)} ms` : 'n/a';
  const paint = s.tapToPaintMs !== undefined ? `${s.tapToPaintMs.toFixed(1)} ms` : 'n/a';
  const slow = (s.tapToAudioMs ?? 0) > 100 || (s.tapToPaintMs ?? 0) > 100;
  console[slow ? 'warn' : 'info'](`[perf] ${s.label}: tap→audio ${audio}, tap→paint ${paint}${slow ? '  (over 100 ms)' : ''}`);
}
