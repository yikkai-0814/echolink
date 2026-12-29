/**
 * Uploads in the database: the safety net for production. Render's disk is
 * wiped on every deploy, so when Cloudinary refuses a file (wrong key, quota,
 * outage) the bytes are kept in the UploadedFile table instead and served at
 * /media/uploads/<file>, the same address as local uploads.
 */
import type { RequestHandler } from 'express';
import { prisma } from '../../db';
import type { MediaStorage, StoredKind } from './mediaStorage';

const PREFIX = '/media/uploads/';

/** The only formats mediaStore.ts accepts. Anything else is never served. */
const CONTENT_TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  webm: 'audio/webm',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  wav: 'audio/wav',
  mp3: 'audio/mpeg',
};

export class DatabaseStorage implements MediaStorage {
  async save(bytes: Buffer, name: string, ext: string, _kind: StoredKind): Promise<string> {
    const file = `${name}.${ext}`;
    await prisma.uploadedFile.create({ data: { name: file, data: new Uint8Array(bytes) } });
    return PREFIX + file;
  }

  owns(url: string): boolean {
    return url.startsWith(PREFIX);
  }

  async remove(url: string): Promise<void> {
    if (!this.owns(url)) return;
    await prisma.uploadedFile.deleteMany({ where: { name: url.slice(PREFIX.length) } });
  }
}

/** Tries `first`; when that fails, the file goes to `second`, so the teacher's card is still saved. */
export class FallbackStorage implements MediaStorage {
  constructor(
    private readonly first: MediaStorage,
    private readonly second: MediaStorage,
  ) {}

  async save(bytes: Buffer, name: string, ext: string, kind: StoredKind): Promise<string> {
    try {
      return await this.first.save(bytes, name, ext, kind);
    } catch (err) {
      console.warn('[storage] kept in the database instead:', err instanceof Error ? err.message : err);
      return this.second.save(bytes, name, ext, kind);
    }
  }

  owns(url: string): boolean {
    return this.first.owns(url) || this.second.owns(url);
  }

  async remove(url: string): Promise<void> {
    await (this.first.owns(url) ? this.first : this.second).remove(url);
  }
}

/** GET /media/uploads/:file for files kept in the database. Unknown names fall through to the 404. */
export const serveDatabaseUpload: RequestHandler<{ file: string }> = async (req, res, next) => {
  const type = CONTENT_TYPES[req.params.file.split('.').pop() ?? ''];
  const found = type && (await prisma.uploadedFile.findUnique({ where: { name: req.params.file } }));
  if (!found) return next();
  const bytes = Buffer.from(found.data);
  // The name is a random id and its bytes never change, so it can be cached for good.
  res.set({ 'Content-Type': type, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff', 'Accept-Ranges': 'bytes' });
  // Safari only plays a recording when the server can send a part of it.
  const range = req.range(bytes.length);
  if (Array.isArray(range) && range.type === 'bytes' && range.length === 1) {
    const { start, end } = range[0];
    res.status(206).set('Content-Range', `bytes ${start}-${end}/${bytes.length}`).end(bytes.subarray(start, end + 1));
    return;
  }
  res.end(bytes);
};
