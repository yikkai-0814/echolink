/**
 * Records the teacher's voice with the MediaRecorder API (Proposal
 * Module 6: "Record the teacher's own voice for prompts and card audio").
 *
 *   idle -> (start) -> recording -> (stop / 8 s limit) -> done (blob ready)
 *
 * The microphone is released as soon as recording stops, so the browser's
 * "recording" indicator goes away. Microphone access needs a secure page
 * (https or localhost); otherwise `supported` is false and the UI offers a
 * file picker instead.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_RECORDING_MS, pickRecordingMimeType } from './recording';

export type RecorderState = 'idle' | 'recording' | 'done';

export const recordingSupported = () =>
  typeof window !== 'undefined' && window.isSecureContext && !!navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== 'undefined';

export function useVoiceRecorder() {
  const [state, setState] = useState<RecorderState>('idle');
  const [blob, setBlob] = useState<Blob | null>(null);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const ticker = useRef<number | null>(null);
  const limit = useRef<number | null>(null);

  const releaseMic = () => {
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (ticker.current !== null) window.clearInterval(ticker.current);
    if (limit.current !== null) window.clearTimeout(limit.current);
    ticker.current = limit.current = null;
  };

  const stop = useCallback(() => {
    if (recorder.current?.state === 'recording') recorder.current.stop();
  }, []);

  const start = useCallback(async () => {
    setError(null);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      setError('The microphone is not available. Please allow microphone access in the browser and try again.');
      return;
    }
    const mimeType = pickRecordingMimeType((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream.current, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size > 0 && chunks.push(e.data);
    rec.onstop = () => {
      releaseMic();
      setBlob(new Blob(chunks, { type: rec.mimeType || mimeType || 'audio/webm' }));
      setState('done');
    };
    recorder.current = rec;
    rec.start();
    setBlob(null);
    setState('recording');

    const startedAt = performance.now();
    setElapsedMs(0);
    ticker.current = window.setInterval(() => setElapsedMs(performance.now() - startedAt), 100);
    limit.current = window.setTimeout(stop, MAX_RECORDING_MS);
  }, [stop]);

  const reset = useCallback(() => {
    setBlob(null);
    setElapsedMs(0);
    setState('idle');
  }, []);

  // Leaving the page while recording: stop and free the microphone.
  useEffect(
    () => () => {
      if (recorder.current?.state === 'recording') {
        recorder.current.onstop = null;
        recorder.current.stop();
      }
      releaseMic();
    },
    [],
  );

  return { state, blob, elapsedMs, error, start, stop, reset };
}
