/**
 * Where teacher uploads (photos, voice recordings, student pictures) are
 * kept. One small interface, three providers:
 *
 *   LocalStorage       backend/media/uploads/   development and tests
 *   CloudinaryStorage  Cloudinary               production (Render has no persistent disk)
 *   DatabaseStorage    table UploadedFile       production, when Cloudinary refuses a file
 *
 * STORAGE=local|cloudinary picks one at start-up (getStorage). Nothing else in
 * the app knows which one is used: callers get a public URL back and store
 * it, so another provider (S3, R2, Supabase ...) only needs a new class here.
 *
 * Seeded pictograms and audio are NOT uploads: they stay static files under
 * /media, served by the app itself.
 *
 * Security stays in mediaStore.ts: the type is decided from the bytes and the
 * name and extension are chosen by the server before anything reaches here.
 */
import { config } from '../../config';
import { CloudinaryStorage } from './cloudinaryStorage';
import { DatabaseStorage, FallbackStorage } from './databaseStorage';
import { LocalStorage } from './localStorage';

export type StoredKind = 'image' | 'audio' | 'generated-svg';

export interface MediaStorage {
  /** Stores the bytes as <name>.<ext> and returns the URL the app will use. */
  save(bytes: Buffer, name: string, ext: string, kind: StoredKind): Promise<string>;
  /** True if this provider stored the file at this URL (seeded /media files are never ours). */
  owns(url: string): boolean;
  /** Deletes a file this provider stored. Never throws for a file that is already gone. */
  remove(url: string): Promise<void>;
}

let instance: MediaStorage | null = null;

export function getStorage(): MediaStorage {
  if (!instance) instance = config.storage === 'cloudinary' ? new FallbackStorage(new CloudinaryStorage(config.cloudinary), new DatabaseStorage()) : new LocalStorage(config.uploadsDir);
  return instance;
}

/** Tests only: use a specific provider. */
export function setStorageForTests(storage: MediaStorage | null) {
  instance = storage;
}
