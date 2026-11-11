// @vitest-environment jsdom
/**
 * The reward after a correct answer: calm, quick, once, and motion-free when
 * animations are off.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { COUNTER_POP_MS, STAR_FLIGHT_MS, celebrate, motionAllowed } from './celebrate';
import { SUCCESS_PAUSE_MS } from '../learning/useErrorlessPrompt';

afterEach(() => {
  vi.useRealTimers();
  delete document.documentElement.dataset.animations;
  document.body.innerHTML = '';
});

function box() {
  const el = document.createElement('div');
  document.body.append(el);
  return el;
}

describe('reward star', () => {
  it('takes under 800 ms in total and never delays the next question', () => {
    expect(STAR_FLIGHT_MS + COUNTER_POP_MS).toBeLessThan(800);
    expect(STAR_FLIGHT_MS + COUNTER_POP_MS).toBeLessThan(SUCCESS_PAUSE_MS);
  });

  it('without motion: counts at once, and nothing moves', () => {
    const onCount = vi.fn();
    celebrate({ from: box(), to: box(), motion: false, onCount });
    expect(onCount).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-reward-star]')).toBeNull();
  });

  it('respects the child’s "animations off" setting', () => {
    document.documentElement.dataset.animations = 'off';
    expect(motionAllowed()).toBe(false);
  });

  it('with motion: one star flies, the counter counts once on arrival and pops once', () => {
    vi.useFakeTimers();
    const animations: Array<{ el: Element; keyframes: unknown; finish(): void }> = [];
    const animate = vi.fn(function (this: Element, keyframes: unknown) {
      const anim = { onfinish: null as null | (() => void), oncancel: null, finish: () => anim.onfinish?.() };
      animations.push({ el: this, keyframes, finish: () => anim.finish() });
      return anim;
    });
    Object.defineProperty(HTMLElement.prototype, 'animate', { value: animate, configurable: true });
    const to = box();
    const onCount = vi.fn();
    celebrate({ from: box(), to, motion: true, onCount });

    expect(document.querySelectorAll('[data-reward-star]')).toHaveLength(1);
    expect(onCount).not.toHaveBeenCalled(); // counts when the star arrives
    animations[0].finish();
    expect(onCount).toHaveBeenCalledTimes(1);
    expect(document.querySelector('[data-reward-star]')).toBeNull();
    expect(animations.filter((a) => a.el === to)).toHaveLength(1); // one pop
    vi.advanceTimersByTime(1000); // the safety net does not count again
    expect(onCount).toHaveBeenCalledTimes(1);
    delete (HTMLElement.prototype as { animate?: unknown }).animate;
  });
});
