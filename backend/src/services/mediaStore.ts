/**
 * Saves uploaded pictures and recordings into media/uploads/.
 *
 * Security (Proposal Section 2): the browser's file name and MIME type are
 * NOT trusted. The type is decided from the file's first bytes ("magic
 * numbers"), and only a short list of picture and audio formats is accepted.
 * The server picks the file name (random UUID) and extension itself, so an
 * upload can never be saved as .html/.svg/.js and served back as a page
 * (no stored cross-site scripting through /media).
 */
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { config } from '../config';
import { HttpError } from '../middleware/errorHandler';

export type MediaKind = 'image' | 'audio';

const ascii = (b: Buffer, start: number, text: string) => b.subarray(start, start + text.length).toString('latin1') === text;

/**
 * Pure helper (unit-tested): the file extension for these bytes, or null if
 * they are not an accepted format of that kind.
 */
export function sniffMedia(bytes: Buffer, kind: MediaKind): string | null {
  if (bytes.length < 12) return null;
  if (kind === 'image') {
    if (bytes[0] === 0x89 && ascii(bytes, 1, 'PNG')) return 'png';
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return 'jpg';
    if (ascii(bytes, 0, 'RIFF') && ascii(bytes, 8, 'WEBP')) return 'webp';
    return null;
  }
  // Audio. MediaRecorder gives WebM/Opus (Chrome, Edge, Firefox) or MP4/AAC (Safari, iPad).
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return 'webm';
  if (ascii(bytes, 0, 'OggS')) return 'ogg';
  if (ascii(bytes, 4, 'ftyp')) return 'm4a';
  if (ascii(bytes, 0, 'RIFF') && ascii(bytes, 8, 'WAVE')) return 'wav';
  if (ascii(bytes, 0, 'ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) return 'mp3';
  return null;
}

/** Checks and saves one upload. Returns its public URL, e.g. /media/uploads/<uuid>.png */
export async function saveUpload(file: Express.Multer.File, kind: MediaKind): Promise<string> {
  const ext = sniffMedia(file.buffer, kind);
  if (!ext) {
    throw new HttpError(400, kind === 'image' ? 'Please choose a JPG, PNG or WebP picture' : 'That recording could not be read');
  }
  return saveFile(file.buffer, ext);
}

/** Saves bytes the server made itself (e.g. a generated avatar). */
export async function saveFile(data: Buffer | string, ext: string): Promise<string> {
  await mkdir(config.uploadsDir, { recursive: true });
  const name = `${randomUUID()}.${ext}`;
  await writeFile(join(config.uploadsDir, name), data);
  return `/media/uploads/${name}`;
}
