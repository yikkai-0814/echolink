/**
 * Which of the device's own voices reads a text without a recording.
 *
 * Many tablets have no Malay voice, and asking such a tablet for Malay gives
 * silence. Indonesian is very close to Malay, so it is the next choice. After
 * that the device's normal voice: an odd accent is better than no sound.
 */
type Voice = Pick<SpeechSynthesisVoice, 'lang' | 'default'>;

const SPEECH_LANG = { en: 'en-GB', ms: 'ms-MY' } as const;
/** "in" is the old code for Indonesian, still used by some Android versions. */
const LANGUAGES = { en: ['en'], ms: ['ms', 'id', 'in'] } as const;

export function chooseVoice<V extends Voice>(voices: V[], lang: 'en' | 'ms'): { voice: V | null; speechLang: string } {
  const speaks = (v: V, code: string) => v.lang.toLowerCase().split(/[-_]/)[0] === code;
  for (const code of LANGUAGES[lang]) {
    const voice = voices.find((v) => speaks(v, code));
    if (voice) return { voice, speechLang: voice.lang };
  }
  const voice = voices.find((v) => v.default) ?? voices[0] ?? null;
  // No list yet (some browsers load it late): ask for the language itself.
  return { voice, speechLang: voice?.lang ?? SPEECH_LANG[lang] };
}
