/**
 * One recording slot: Record -> Stop (with a recording dot and timer) ->
 * Play -> Record again / Remove. Labelled buttons with icons.
 * Without microphone access (or on a non-secure page) the teacher can pick
 * an audio file instead.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { buttonClass } from '../../components/staffUi';
import { MicIcon, PlayIcon, StopIcon } from '../../components/icons';
import { MAX_RECORDING_MS, formatSeconds } from './recording';
import { recordingSupported, useVoiceRecorder } from './useVoiceRecorder';

interface Props {
  label: string;
  /** What to say, e.g. "Say: “Find the apple”". */
  script: string;
  value: Blob | null;
  onChange(blob: Blob | null): void;
}

export function VoiceRecorder({ label, script, value, onChange }: Props) {
  const rec = useVoiceRecorder();
  const canRecord = recordingSupported();

  // Hand a finished recording to the form.
  useEffect(() => {
    if (rec.state === 'done' && rec.blob) onChange(rec.blob);
  }, [rec.state, rec.blob, onChange]);

  const previewUrl = useMemo(() => (value ? URL.createObjectURL(value) : null), [value]);
  useEffect(() => () => void (previewUrl && URL.revokeObjectURL(previewUrl)), [previewUrl]);

  // Play / stop the recording with a labelled button (instead of the browser's small player).
  const player = useRef<HTMLAudioElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(false), [previewUrl]);
  const togglePlay = () => {
    const a = player.current;
    if (!a) return;
    if (playing) {
      a.pause();
      a.currentTime = 0;
      setPlaying(false);
    } else {
      a.currentTime = 0;
      void a.play().then(() => setPlaying(true), () => setPlaying(false));
    }
  };
  const iconButton = `${buttonClass.secondary} inline-flex items-center gap-2`;

  return (
    <div className="min-w-0 rounded-xl border border-calm-line p-3">
      <p className="text-sm font-medium">{label}</p>
      <p className="mb-2 text-sm text-calm-muted">{script}</p>

      <div className="flex flex-wrap items-center gap-2">
        {canRecord && rec.state !== 'recording' && (
          <button type="button" className={iconButton} onClick={() => void rec.start()}>
            <MicIcon /> {value ? 'Record again' : 'Record'}
          </button>
        )}
        {rec.state === 'recording' && (
          <>
            <button type="button" className={`${buttonClass.primary} inline-flex items-center gap-2`} onClick={rec.stop}>
              <StopIcon /> Stop
            </button>
            {/* Recording indicator and timer (staff screen: a red dot is fine here). */}
            <span role="status" className="inline-flex items-center gap-2 text-sm font-medium tabular-nums text-calm-ink">
              <span aria-hidden className="h-3 w-3 animate-pulse rounded-full bg-red-600" />
              Recording {formatSeconds(rec.elapsedMs)} / {formatSeconds(MAX_RECORDING_MS)}
            </span>
          </>
        )}
        {previewUrl && rec.state !== 'recording' && (
          <>
            <button type="button" className={iconButton} onClick={togglePlay} aria-pressed={playing}>
              {playing ? <StopIcon /> : <PlayIcon />} {playing ? 'Stop playing' : 'Play'}
            </button>
            <button
              type="button"
              className={buttonClass.quiet}
              onClick={() => {
                rec.reset();
                onChange(null);
              }}
            >
              Remove
            </button>
            <audio ref={player} src={previewUrl} preload="auto" onEnded={() => setPlaying(false)} className="hidden" />
          </>
        )}
      </div>

      {!canRecord && <p className="mt-2 text-xs text-calm-muted">Recording needs the microphone on a secure page (https or localhost). You can choose a recording file instead.</p>}
      {(!canRecord || !value) && (
        <div className="mt-2">
          <button type="button" className={buttonClass.quiet} onClick={() => fileInput.current?.click()}>
            {canRecord ? 'or choose a recording file' : 'Choose a recording file'}
          </button>
          <input
            ref={fileInput}
            type="file"
            accept="audio/*"
            tabIndex={-1}
            aria-hidden
            className="sr-only"
            onChange={(e) => {
              onChange(e.target.files?.[0] ?? null);
              e.target.value = '';
            }}
          />
        </div>
      )}
      {rec.error && <p role="alert" className="mt-2 text-sm text-calm-ink">{rec.error}</p>}
    </div>
  );
}
