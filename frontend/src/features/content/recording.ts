/**
 * Pure helpers for voice recording and photos in the Content Builder
 * (unit-tested in content.test.ts).
 */

/** A card word or prompt is short. Recording stops by itself after this. */
export const MAX_RECORDING_MS = 8000;

/** Must match the server limit (backend/src/middleware/upload.ts). */
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

/** Longest side of an uploaded photo. Big camera photos are scaled down so the tablet loads them fast. */
export const PHOTO_MAX_SIDE = 800;

/**
 * Formats MediaRecorder can produce, best first:
 * - WebM/Opus: Chrome, Edge, Firefox, Android tablets
 * - MP4/AAC:   Safari and iPad
 * The server accepts both (it checks the bytes, see mediaStore.ts), and the
 * tablet's Web Audio API can decode the one its own browser recorded.
 */
const CANDIDATES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];

/** The first format this browser can record, or '' to let the browser choose. */
export function pickRecordingMimeType(isSupported: (type: string) => boolean): string {
  return CANDIDATES.find((t) => isSupported(t)) ?? '';
}

/** File extension for an uploaded recording (the server re-checks the bytes anyway). */
export function extensionFor(mimeType: string): string {
  if (mimeType.includes('mp4') || mimeType.includes('aac')) return 'm4a';
  if (mimeType.includes('ogg')) return 'ogg';
  if (mimeType.includes('mpeg')) return 'mp3';
  if (mimeType.includes('wav')) return 'wav';
  return 'webm';
}

/** 1234 -> "1.2 s" */
export const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** Size to scale a photo to so its longest side is at most `maxSide` (never enlarges). */
export function scaledSize(width: number, height: number, maxSide = PHOTO_MAX_SIDE): { width: number; height: number } {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** The prompt the teacher should read out, e.g. "Find the apple" / "Cari epal". */
export function promptFor(label: string, language: 'en' | 'ms'): string {
  return language === 'ms' ? `Cari ${label}` : `Find the ${label}`;
}
