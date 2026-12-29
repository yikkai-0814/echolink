import { describe, expect, it, vi } from 'vitest';
import { chooseVoice, voicesListed } from './speechVoice';

const v = (lang: string, isDefault = false, name = lang, localService = true) => ({ lang, default: isDefault, name, localService });

describe('the voice for a text without a recording', () => {
  it('Malay: a Malay voice, then Indonesian, then the normal voice of the device', () => {
    expect(chooseVoice([v('en-US', true), v('id-ID'), v('ms_MY')], 'ms').speechLang).toBe('ms_MY');
    expect(chooseVoice([v('en-US', true), v('id-ID')], 'ms').speechLang).toBe('id-ID');
    expect(chooseVoice([v('in_ID'), v('en-US', true)], 'ms').speechLang).toBe('in_ID');
    expect(chooseVoice([v('zh-CN'), v('en-US', true)], 'ms').speechLang).toBe('en-US');
  });
  it('English: an English voice, whatever the normal voice is', () => {
    expect(chooseVoice([v('ms-MY', true), v('en-AU')], 'en').speechLang).toBe('en-AU');
  });
  it('asks for the language when the device has not listed its voices', () => {
    expect(chooseVoice([], 'ms')).toEqual({ voice: null, speechLang: 'ms-MY' });
  });
  it('English: always the same woman, like the recordings, in any order of the list', () => {
    const david = v('en-US', true, 'Microsoft David - English (United States)');
    const mark = v('en-US', false, 'Microsoft Mark - English (United States)');
    const zira = v('en-US', false, 'Microsoft Zira - English (United States)');
    const ukMale = v('en-GB', false, 'Google UK English Male', false);
    const ukFemale = v('en-GB', false, 'Google UK English Female', false);
    for (const list of [[david, mark, zira], [zira, mark, david], [ukFemale, ukMale, david, mark, zira]]) {
      expect(chooseVoice(list, 'en').voice).toBe(zira);
    }
    expect(chooseVoice([ukMale, ukFemale], 'en').voice).toBe(ukFemale);
  });
  it('voices from the internet that are listed later do not change the choice', () => {
    const own = v('en-US', true, 'English United States');
    expect(chooseVoice([own], 'en').voice).toBe(own);
    expect(chooseVoice([v('en-GB', false, 'Google UK English Female', false), own], 'en').voice).toBe(own);
  });
});

describe('waiting for the list of voices', () => {
  const synth = (list: unknown[]) => Object.assign(new EventTarget(), { getVoices: () => list as SpeechSynthesisVoice[] });

  it('goes on when the browser has listed them', async () => {
    const list: unknown[] = [];
    const s = synth(list);
    let ready = false;
    const waiting = voicesListed(s).then(() => (ready = true));
    s.dispatchEvent(new Event('voiceschanged')); // still empty
    await Promise.resolve();
    expect(ready).toBe(false);
    list.push({});
    s.dispatchEvent(new Event('voiceschanged'));
    await waiting;
    expect(ready).toBe(true);
  });
  it('does not wait for ever on a device without voices', async () => {
    vi.useFakeTimers();
    const waiting = voicesListed(synth([]), 1000);
    vi.advanceTimersByTime(1000);
    await expect(waiting).resolves.toBeUndefined();
    vi.useRealTimers();
  });
});
