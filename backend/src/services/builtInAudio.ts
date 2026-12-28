/**
 * EchoLink's own recordings (backend/media/audio/<pack>/), found by name:
 * word-apple.wav, prompt-apple.wav, phrase-try_again.wav.
 *
 * The seed stores the address of each recording it finds. A recording added
 * later (Bahasa Melayu) is not in a database that was seeded before, so the
 * bundle and the content library also look here. A recording in the database,
 * e.g. a teacher's own voice, always comes first.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { config } from '../config';

/** If both an .mp3 and a .wav exist, the .mp3 (a real recording) wins. */
const EXTENSIONS = ['.mp3', '.m4a', '.ogg', '.webm', '.wav'];
const folders = new Map<string, Set<string>>();

function filesIn(packKey: string): Set<string> {
  let files = folders.get(packKey);
  if (!files) {
    try {
      files = new Set(readdirSync(join(config.mediaDir, 'audio', packKey)));
    } catch {
      files = new Set(); // no folder: this pack has no recordings
    }
    folders.set(packKey, files);
  }
  return files;
}

export function builtInRecording(packKey: string, name: string): string | null {
  const files = filesIn(packKey);
  const ext = EXTENSIONS.find((e) => files.has(name + e));
  return ext ? `/media/audio/${packKey}/${name}${ext}` : null;
}

/** For a card: only a built-in one. A teacher's card is said in the teacher's voice, or by the tablet. */
export const cardRecording = (packKey: string, kind: 'word' | 'prompt', card: { key: string; createdById: string | null }) =>
  card.createdById ? null : builtInRecording(packKey, `${kind}-${card.key}`);
