/**
 * What Numbers says. English uses recordings in backend/media/audio/numbers-en/
 * (made by `npm run assets:audio`). Bahasa Melayu has none yet, so the tablet's
 * own voice reads the text.
 *
 * To add Malay recordings: put the same 11 file names (1..5, find-1..find-5,
 * how-many, as .wav) in backend/media/audio/numbers-ms/ and add 'ms' below.
 */
import type { Clip } from '../../../../services/audioService';

export type Lang = 'en' | 'ms';
const RECORDED: Lang[] = ['en'];

const WORDS: Record<Lang, string[]> = {
  en: ['one', 'two', 'three', 'four', 'five'],
  ms: ['satu', 'dua', 'tiga', 'empat', 'lima'],
};
const FIND: Record<Lang, string> = { en: 'Find', ms: 'Cari' };
const HOW_MANY: Record<Lang, string> = { en: 'How many?', ms: 'Berapa banyak?' };

const clip = (lang: Lang, file: string, text: string): Clip => ({
  url: RECORDED.includes(lang) ? `/media/audio/numbers-${lang}/${file}.wav` : null,
  text,
});

export const sayNumber = (n: number, lang: Lang) => clip(lang, String(n), WORDS[lang][n - 1]);
export const sayFind = (n: number, lang: Lang) => clip(lang, `find-${n}`, `${FIND[lang]} ${WORDS[lang][n - 1]}`);
export const sayHowMany = (lang: Lang) => clip(lang, 'how-many', HOW_MANY[lang]);

/** Every recording Numbers can play (kept on the tablet for offline use). */
export function numberSoundUrls(lang: Lang): string[] {
  const clips = [sayHowMany(lang), ...[1, 2, 3, 4, 5].flatMap((n) => [sayNumber(n, lang), sayFind(n, lang)])];
  return clips.flatMap((c) => (c.url ? [c.url] : []));
}
