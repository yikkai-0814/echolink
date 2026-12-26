/**
 * What Numbers says. English uses recordings in backend/media/audio/numbers-en/
 * (made by `npm run assets:audio`). Bahasa Melayu has none yet, so the tablet's
 * own voice reads the text.
 *
 * To add Malay recordings: put the same 15 file names (1..5, find-1..find-5,
 * how-many-apples ..., as .wav) in backend/media/audio/numbers-ms/ and add 'ms' below.
 */
import { THINGS_TO_COUNT, type ThingToCount } from '../../../../components/pictures';
import type { Clip } from '../../../../services/audioService';

export type Lang = 'en' | 'ms';
const RECORDED: Lang[] = ['en'];

const WORDS: Record<Lang, string[]> = {
  en: ['one', 'two', 'three', 'four', 'five'],
  ms: ['satu', 'dua', 'tiga', 'empat', 'lima'],
};
const FIND: Record<Lang, string> = { en: 'Find', ms: 'Cari' };
type ThingName = ThingToCount['name'];
const THING_MS: Record<ThingName, string> = { apples: 'epal', balls: 'bola', bananas: 'pisang', oranges: 'oren', pears: 'pear' };
/** Always the plural in English, so the question never gives away that there is one. */
const HOW_MANY: Record<Lang, (thing: ThingName) => string> = {
  en: (thing) => `How many ${thing} are there?`,
  ms: (thing) => `Ada berapa biji ${THING_MS[thing]}?`,
};

const clip = (lang: Lang, file: string, text: string): Clip => ({
  url: RECORDED.includes(lang) ? `/media/audio/numbers-${lang}/${file}.wav` : null,
  text,
});

export const sayNumber = (n: number, lang: Lang) => clip(lang, String(n), WORDS[lang][n - 1]);
export const sayFind = (n: number, lang: Lang) => clip(lang, `find-${n}`, `${FIND[lang]} ${WORDS[lang][n - 1]}`);
export const sayHowMany = (thing: ThingName, lang: Lang) => clip(lang, `how-many-${thing}`, HOW_MANY[lang](thing));

/** Every recording Numbers can play (kept on the tablet for offline use). */
export function numberSoundUrls(lang: Lang): string[] {
  const clips = [...THINGS_TO_COUNT.map((t) => sayHowMany(t.name, lang)), ...[1, 2, 3, 4, 5].flatMap((n) => [sayNumber(n, lang), sayFind(n, lang)])];
  return clips.flatMap((c) => (c.url ? [c.url] : []));
}
