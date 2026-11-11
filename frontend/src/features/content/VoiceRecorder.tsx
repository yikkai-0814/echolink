/**
 * One recording slot: Record -> Stop -> listen back -> Record again / Remove.
 * Without microphone access (or on a non-secure page) the teacher can pick
 * an audio file instead.
 */
import { useEffect, useMemo } from 'react';
import { buttonClass } from '../../components/staffUi';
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

  return (
    <div className="rounded-xl border border-calm-line p-3">
      <p className="text-sm font-medium">{label}</p>
      <p className="mb-2 text-sm text-calm-muted">{script}</p>

      <div className="flex flex-wrap items-center gap-2">
        {canRecord && rec.state !== 'recording' && (
          <button type="button" className={buttonClass.secondary} onClick={() => void rec.start()}>
            ● {value ? 'Record again' : 'Record'}
          </button>
        )}
        {rec.state === 'recording' && (
          <>
            <button type="button" className={buttonClass.primary} onClick={rec.stop}>
              ■ Stop
            </button>
            <span role="status" className="text-sm tabular-nums text-calm-ink">
              Recording… {formatSeconds(rec.elapsedMs)} / {formatSeconds(MAX_RECORDING_MS)}
            </span>
          </>
        )}
        {previewUrl && rec.state !== 'recording' && (
          <>
            <audio controls src={previewUrl} className="h-10 max-w-full" />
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
          </>
        )}
      </div>

      {!canRecord && <p className="mt-2 text-xs text-calm-muted">Recording needs the microphone on a secure page (https or localhost). You can choose a recording file instead:</p>}
      {(!canRecord || !value) && (
        <label className="mt-2 block text-xs text-calm-muted">
          {canRecord ? 'or choose a file: ' : ''}
          <input type="file" accept="audio/*" className="block min-h-10 max-w-full text-xs" onChange={(e) => onChange(e.target.files?.[0] ?? null)} />
        </label>
      )}
      {rec.error && <p className="mt-2 text-sm text-calm-ink">{rec.error}</p>}
    </div>
  );
}
