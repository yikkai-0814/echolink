/**
 * Downloads the open-licensed AAC pictograms pinned in prisma/seed-data/cards.json.
 *
 *   npm run assets:symbols -w backend
 *
 * Source: ARASAAC (https://arasaac.org). Pictograms by Sergio Palao, owned by
 * the Government of Aragón (Spain), licensed CC BY-NC-SA 4.0. See README for
 * the attribution that must stay with the app.
 *
 * Safety: downloads go into a fresh temporary folder first. Each file is only
 * copied into backend/media/images/ if it really is a PNG (checked by its
 * signature) and is a sensible size. Nothing downloaded is ever executed.
 * The PNGs are committed, so teammates don't need to run this.
 */
import { copyFileSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const cardsFile = join(here, '..', 'prisma', 'seed-data', 'cards.json');
const imagesDir = join(here, '..', 'media', 'images');

type Card = { key: string; image?: string; symbol?: { source: string; id: number } };
const cards = JSON.parse(readFileSync(cardsFile, 'utf8')) as { core: Card[]; units: Record<string, Card[]> };
const all = [...cards.core, ...Object.values(cards.units).flat()];

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const MAX_BYTES = 1_000_000;

const downloadDir = mkdtempSync(join(tmpdir(), 'echolink-symbols-'));
let ok = 0;
try {
  for (const card of all) {
    if (card.symbol?.source !== 'arasaac' || !card.image) continue;
    const id = Number(card.symbol.id);
    const url = `https://static.arasaac.org/pictograms/${id}/${id}_300.png`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${card.key}: HTTP ${res.status} for ${url}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > MAX_BYTES || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
      throw new Error(`${card.key}: download is not a valid PNG, refusing to use it`);
    }
    const tmpFile = join(downloadDir, `${id}.png`);
    writeFileSync(tmpFile, bytes);
    copyFileSync(tmpFile, join(imagesDir, card.image));
    console.log(`${card.key.padEnd(15)} ARASAAC #${id}  (${statSync(tmpFile).size} bytes)`);
    ok++;
  }
} finally {
  rmSync(downloadDir, { recursive: true, force: true });
}
console.log(`Downloaded ${ok} ARASAAC pictograms into backend/media/images/.`);
