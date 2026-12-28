/**
 * What Numbers says. English uses recordings in backend/media/audio/numbers-en/
 * (made by `npm run assets:audio`). Bahasa Melayu has none yet, so the tablet's
 * own voice reads the text.
 *
 * To add Malay recordings: put .wav files with the same names as in numbers-en/
 * in backend/media/audio/numbers-ms/ and add 'ms' below.
 */
import { THINGS_TO_COUNT, type ThingToCount } from '../../../../components/pictures';
import type { Clip } from '../../../../services/audioService';
import type { NumberQuestion, Sum } from './planNumbers';
import { SUMS, resultOf } from './planNumbers';

export type Lang = 'en' | 'ms';
const RECORDED: Lang[] = ['en'];

const WORDS: Record<Lang, string[]> = {
  en: ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'],
  ms: ['satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'lapan', 'sembilan', 'sepuluh'],
};
const FIND: Record<Lang, string> = { en: 'Find', ms: 'Cari' };
type ThingName = ThingToCount['name'];
const THING_MS: Record<ThingName, string> = { apples: 'epal', balls: 'bola', bananas: 'pisang', oranges: 'oren', pears: 'pear' };

/** Always the plural in English, so the question never gives away that there is one. */
const ASK: Record<'count' | Sum['op'], { file: string } & Record<Lang, (thing: ThingName) => string>> = {
  count: { file: 'how-many', en: (t) => `How many ${t} are there?`, ms: (t) => `Ada berapa biji ${THING_MS[t]}?` },
  '+': { file: 'altogether', en: (t) => `How many ${t} are there altogether?`, ms: (t) => `Ada berapa biji ${THING_MS[t]} semuanya?` },
  '-': { file: 'left', en: (t) => `How many ${t} are left?`, ms: (t) => `Tinggal berapa biji ${THING_MS[t]}?` },
};

const clip = (lang: Lang, file: string, text: string): Clip => ({
  url: RECORDED.includes(lang) ? `/media/audio/numbers-${lang}/${file}.wav` : null,
  text,
});
const word = (n: number, lang: Lang) => WORDS[lang][n - 1];
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);

export const sayNumber = (n: number, lang: Lang) => clip(lang, String(n), word(n, lang));
export const sayFind = (n: number, lang: Lang) => clip(lang, `find-${n}`, `${FIND[lang]} ${word(n, lang)}`);

/** The question itself. */
export function sayQuestion(q: Pick<NumberQuestion, 'answer' | 'thing' | 'sum'>, lang: Lang): Clip {
  if (!q.thing) return sayFind(q.answer, lang);
  const ask = ASK[q.sum?.op ?? 'count'];
  return clip(lang, `${ask.file}-${q.thing.name}`, ask[lang](q.thing.name));
}

/** After the right answer: "three", "Two and one makes three", "Five take away two leaves three". */
export function sayAnswer(q: Pick<NumberQuestion, 'answer' | 'sum'>, lang: Lang): Clip {
  if (!q.sum) return sayNumber(q.answer, lang);
  const { op, a, b } = q.sum;
  const [x, y, z] = [capital(word(a, lang)), word(b, lang), word(q.answer, lang)];
  if (op === '+') return clip(lang, `add-${a}-${b}`, lang === 'en' ? `${x} and ${y} makes ${z}` : `${x} tambah ${y} jadi ${z}`);
  return clip(lang, `take-${a}-${b}`, lang === 'en' ? `${x} take away ${y} leaves ${z}` : `${x} tolak ${y}, tinggal ${z}`);
}

/** The recordings one level can play. The tablet keeps those of the child's own level for offline use. */
export function numberSoundUrls(lang: Lang, level: number): string[] {
  const numbers = level === 3 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] : [1, 2, 3, 4, 5];
  const finds = level === 1 ? [1, 2, 3, 4, 5] : level === 3 ? [6, 7, 8, 9, 10] : [];
  const sums = level === 4 ? SUMS['+'] : level === 5 ? SUMS['-'] : [];
  const clips = [
    ...numbers.map((n) => sayNumber(n, lang)),
    ...finds.map((n) => sayFind(n, lang)),
    ...(level === 1 ? [] : THINGS_TO_COUNT.map((thing) => sayQuestion({ answer: 1, thing, sum: sums[0] }, lang))),
    ...sums.map((sum) => sayAnswer({ answer: resultOf(sum), sum }, lang)),
  ];
  return clips.flatMap((c) => (c.url ? [c.url] : []));
}
