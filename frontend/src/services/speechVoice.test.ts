import { describe, expect, it } from 'vitest';
import { chooseVoice } from './speechVoice';

const v = (lang: string, isDefault = false) => ({ lang, default: isDefault });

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
  it('asks for the language when the device has not listed its voices yet', () => {
    expect(chooseVoice([], 'ms')).toEqual({ voice: null, speechLang: 'ms-MY' });
  });
});
