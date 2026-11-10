/**
 * Uploads on the local disk (development, tests): backend/media/uploads/,
 * served by Express at /media/uploads/<file>.
 */
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';
import type { MediaStorage, StoredKind } from './mediaStorage';

const PREFIX = '/media/uploads/';

export class LocalStorage implements MediaStorage {
  constructor(private readonly dir: string) {}

  async save(bytes: Buffer, name: string, ext: string, _kind: StoredKind): Promise<string> {
    await mkdir(this.dir, { recursive: true });
    const file = `${name}.${ext}`;
    await writeFile(join(this.dir, file), bytes);
    return PREFIX + file;
  }

  owns(url: string): boolean {
    return url.startsWith(PREFIX);
  }

  async remove(url: string): Promise<void> {
    if (!this.owns(url)) return;
    // basename: a URL can never point outside the uploads folder.
    await unlink(join(this.dir, basename(url.slice(PREFIX.length)))).catch(() => {});
  }
}
