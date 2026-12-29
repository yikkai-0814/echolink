/**
 * Audio service (Performance: tap-to-audio under 100 ms; Usability: calm sound).
 *
 * - preload(urls): downloads and DECODES recordings into memory before a
 *   session starts (Web Audio API). Playing a decoded buffer starts in a few
 *   milliseconds, unlike an <audio> element that may still need to fetch.
 * - Leading/trailing silence in recordings is trimmed once at decode time, so
 *   the sound begins the moment it is started.
 * - Volume is always min(profile volume, profile max volume).
 * - say(): one "voice" channel. A new prompt stops the previous one, so
 *   sounds never pile up.
 * - Web Speech API (text-to-speech) is ONLY a fallback, for cards that have no
 *   recording (e.g. a teacher's new card), with the voice from speechVoice.ts.
 * - chime(): a soft two-note sine chime made in code. There is no buzzer or
 *   error sound anywhere in EchoLink.
 */
import { perfLog } from './perfLog';
import { chooseVoice, voicesListed } from './speechVoice';

export interface Clip {
  url: string | null;
  text: string;
}

interface Decoded {
  buffer: AudioBuffer;
  offset: number; // seconds of leading silence to skip
  duration: number; // seconds of real sound
}

const SILENCE_THRESHOLD = 0.01;

class AudioService {
  private ctx: AudioContext | null = null;
  private cache = new Map<string, Promise<Decoded | null>>();
  private volume = 0.5;
  private maxVolume = 0.8;
  private voice: { stop(): void } | null = null;
  /** The browser's list of voices: asked for when the app starts, so it is there at the first tap. */
  private voices = typeof window !== 'undefined' && 'speechSynthesis' in window ? voicesListed(window.speechSynthesis) : Promise.resolve();

  /** Must be called from inside a tap handler once (browser autoplay rules). */
  unlock() {
    const ctx = this.context();
    if (!ctx) return; // no Web Audio: recordings fall back to text-to-speech
    if (ctx.state === 'suspended') void ctx.resume();
    // A silent buffer "warms up" iOS Safari.
    const src = ctx.createBufferSource();
    src.buffer = ctx.createBuffer(1, 1, 22050);
    src.connect(ctx.destination);
    src.start();
  }

  isUnlocked() {
    return this.ctx?.state === 'running';
  }

  setVolume(volume: number, maxVolume: number) {
    this.volume = volume;
    this.maxVolume = maxVolume;
  }

  /** The level actually used: never above the profile's maximum. */
  effectiveVolume() {
    return Math.max(0, Math.min(this.volume, this.maxVolume, 1));
  }

  /** Download and decode recordings now, so playing them later is instant. */
  async preload(urls: Array<string | null | undefined>) {
    await Promise.all(urls.filter((u): u is string => !!u).map((u) => this.load(u)));
  }

  /**
   * Speak one clip on the voice channel (stops whatever was speaking).
   * Resolves when it has finished.
   */
  async say(clip: Clip, lang: 'en' | 'ms'): Promise<void> {
    this.stopVoice();
    const generation = this.generation;
    const decoded = clip.url ? await this.load(clip.url) : null;
    // A newer say()/stopVoice() happened while loading: don't talk over it.
    if (generation !== this.generation) return;
    if (decoded) return this.playBuffer(decoded);
    return this.speak(clip.text, lang);
  }

  /** Speak several clips one after another (the AAC sentence strip). */
  async saySequence(clips: Clip[], lang: 'en' | 'ms') {
    this.stopVoice();
    const generation = this.generation;
    for (const clip of clips) {
      if (generation !== this.generation) return; // interrupted
      await this.sayWithoutInterrupting(clip, lang);
    }
  }

  stopVoice() {
    this.generation++;
    this.voice?.stop();
    this.voice = null;
  }

  private generation = 0;

  /** Changes each time something is said or stopped: tells a delayed sound that it is too late. */
  get turn() {
    return this.generation;
  }

  private async sayWithoutInterrupting(clip: Clip, lang: 'en' | 'ms') {
    const decoded = clip.url ? await this.load(clip.url) : null;
    if (decoded) return this.playBuffer(decoded);
    return this.speak(clip.text, lang);
  }

  /** Soft success chime: two gentle sine notes, quiet, no harsh attack. */
  chime() {
    const ctx = this.context();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const level = 0.18 * this.effectiveVolume();
    const now = ctx.currentTime;
    for (const [freq, delay] of [
      [659.25, 0], // E5
      [987.77, 0.13], // B5
    ]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(level, now + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.9);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + 1);
    }
    perfLog.audioStarted();
  }

  // --------------------------------------------------------------- internals

  /**
   * The Web Audio context, or null in a browser without Web Audio (then every
   * clip is spoken by text-to-speech and the chime is skipped, instead of the
   * session failing to start). Older Safari names it webkitAudioContext.
   */
  private context(): AudioContext | null {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      this.ctx = new Ctor();
    }
    return this.ctx;
  }

  private load(url: string): Promise<Decoded | null> {
    let entry = this.cache.get(url);
    if (!entry) {
      entry = fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then((data) => {
          const ctx = this.context();
          return ctx ? ctx.decodeAudioData(data) : Promise.reject(new Error('no Web Audio in this browser'));
        })
        .then(trimSilence)
        .catch((err) => {
          console.warn(`[audio] could not load ${url}, will use text-to-speech`, err);
          this.cache.delete(url); // allow a retry later (e.g. back online)
          return null;
        });
      this.cache.set(url, entry);
    }
    return entry;
  }

  private playBuffer(d: Decoded): Promise<void> {
    const ctx = this.context()!; // a decoded clip means Web Audio exists
    if (ctx.state === 'suspended') void ctx.resume();
    const src = ctx.createBufferSource();
    const gain = ctx.createGain();
    src.buffer = d.buffer;
    gain.gain.value = this.effectiveVolume();
    src.connect(gain).connect(ctx.destination);

    return new Promise<void>((resolve) => {
      // Safety net: resolve even if 'ended' never fires (e.g. context suspended).
      const timer = window.setTimeout(resolve, d.duration * 1000 + 600);
      const done = () => {
        window.clearTimeout(timer);
        resolve();
      };
      src.onended = done;
      this.voice = {
        stop: () => {
          src.onended = null;
          try {
            src.stop();
          } catch {
            /* already stopped */
          }
          done();
        },
      };
      src.start(0, d.offset, d.duration);
      perfLog.audioStarted();
    });
  }

  private async speak(text: string, lang: 'en' | 'ms'): Promise<void> {
    if (!('speechSynthesis' in window) || !text) return;
    const synth = window.speechSynthesis;
    // Only when needed: Safari wants speech to start inside the tap itself.
    if (!synth.getVoices().length) {
      const generation = this.generation;
      await this.voices;
      if (generation !== this.generation) return; // something else was said, or the page was left
    }
    const utter = new SpeechSynthesisUtterance(text);
    const { voice, speechLang } = chooseVoice(synth.getVoices(), lang);
    utter.lang = speechLang;
    if (voice) utter.voice = voice;
    utter.rate = 0.9; // a little slower = calmer and clearer
    utter.volume = this.effectiveVolume();

    return new Promise<void>((resolve) => {
      const timer = window.setTimeout(resolve, 2000 + text.length * 120);
      const done = () => {
        window.clearTimeout(timer);
        resolve();
      };
      utter.onend = done;
      utter.onerror = done;
      this.voice = {
        stop: () => {
          utter.onend = null;
          synth.cancel();
          done();
        },
      };
      synth.speak(utter);
      perfLog.audioStarted();
    });
  }
}

/** Find where the real sound starts and ends (skip silent padding). */
function trimSilence(buffer: AudioBuffer): Decoded {
  const data = buffer.getChannelData(0);
  let start = 0;
  while (start < data.length && Math.abs(data[start]) < SILENCE_THRESHOLD) start++;
  let end = data.length - 1;
  while (end > start && Math.abs(data[end]) < SILENCE_THRESHOLD) end--;
  const pad = Math.floor(buffer.sampleRate * 0.02); // keep 20 ms so words aren't clipped
  const s = Math.max(0, start - pad);
  const e = Math.min(data.length, end + pad);
  return { buffer, offset: s / buffer.sampleRate, duration: Math.max(0.05, (e - s) / buffer.sampleRate) };
}

export const audioService = new AudioService();
