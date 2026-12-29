/**
 * Which of the device's own voices reads a text without a recording.
 *
 * Many tablets have no Malay voice, and asking such a tablet for Malay gives
 * silence. Indonesian is very close to Malay, so it is the next choice. After
 * that the device's normal voice: an odd accent is better than no sound.
 *
 * A device often has several voices for one language, men and women. The child
 * must always hear the same one, so the choice never depends on the order of
 * the list:
 *   1. a voice on the device itself (it also works offline; voices from the
 *      internet are listed later or not at all, which would change the choice);
 *   2. one that sounds like our recordings: a woman in English, a man in Malay.
 *      Browsers don't tell which is which, so this goes by the known names;
 *   3. the device's normal voice, then by name.
 */
type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'default' | 'name' | 'localService'>;

const SPEECH_LANG = { en: 'en-GB', ms: 'ms-MY' } as const;
/** "in" is the old code for Indonesian, still used by some Android versions. */
const LANGUAGES = { en: ['en'], ms: ['ms', 'id', 'in'] } as const;

/** Names on Windows, Edge, Apple and Chrome. The first one is the voice of our recordings. */
const LIKE_RECORDINGS = {
  en: /\b(zira|female|hazel|susan|heera|catherine|linda|jenny|aria|sonia|libby|samantha|karen|moira|tessa|serena|kate|martha|google us english)\b/i,
  ms: /\b(rizwan|osman|andika|ardi)\b/i,
} as const;
const UNLIKE_RECORDINGS = {
  en: /\b(david|mark|male|george|james|richard|ravi|sean|guy|ryan|daniel|alex|fred|arthur|gordon|rishi|aaron)\b/i,
  ms: /\b(yasmin|amira|gadis|damayanti)\b/i,
} as const;

export function chooseVoice<V extends Voice>(voices: V[], lang: 'en' | 'ms'): { voice: V | null; speechLang: string } {
  const speaks = (v: V, code: string) => v.lang.toLowerCase().split(/[-_]/)[0] === code;
  const likeness = (v: V) => (LIKE_RECORDINGS[lang].test(v.name) ? 0 : UNLIKE_RECORDINGS[lang].test(v.name) ? 2 : 1);
  const best = (list: V[]) =>
    [...list].sort(
      (a, b) =>
        Number(b.localService) - Number(a.localService) ||
        likeness(a) - likeness(b) ||
        Number(b.default) - Number(a.default) ||
        a.name.localeCompare(b.name),
    )[0];
  for (const code of LANGUAGES[lang]) {
    const voice = best(voices.filter((v) => speaks(v, code)));
    if (voice) return { voice, speechLang: voice.lang };
  }
  const voice = voices.find((v) => v.default) ?? voices[0] ?? null;
  // The device lists no voices: ask for the language itself.
  return { voice, speechLang: voice?.lang ?? SPEECH_LANG[lang] };
}

type Synth = Pick<SpeechSynthesis, 'getVoices' | 'addEventListener' | 'removeEventListener'>;

/**
 * Browsers load the list of voices in the background, so it can be empty at the
 * first tap. Resolves when it is there, or after `maxMs` (some devices never list any).
 */
export function voicesListed(synth: Synth, maxMs = 1000): Promise<void> {
  if (synth.getVoices().length) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      synth.removeEventListener('voiceschanged', check);
      resolve();
    };
    const check = () => {
      if (synth.getVoices().length) done();
    };
    const timer = setTimeout(done, maxMs);
    synth.addEventListener('voiceschanged', check);
  });
}
