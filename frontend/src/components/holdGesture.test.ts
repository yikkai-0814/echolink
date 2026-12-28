import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOLD_MS, createHold, slidOff } from './holdGesture';

describe('press-and-hold (Home / Log out buttons)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('a short tap does nothing and reports "let go too early" (so the hint is shown)', () => {
    const onComplete = vi.fn();
    const hold = createHold(HOLD_MS, onComplete);
    hold.start(0);
    vi.advanceTimersByTime(150);
    expect(hold.stop()).toBe(true);
    vi.advanceTimersByTime(HOLD_MS * 2);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('letting go just before 1.2 s still does nothing', () => {
    const onComplete = vi.fn();
    const hold = createHold(HOLD_MS, onComplete);
    hold.start(0);
    vi.advanceTimersByTime(HOLD_MS - 1);
    hold.stop();
    vi.advanceTimersByTime(HOLD_MS);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('holding long enough fires exactly once, and letting go afterwards is not "too early"', () => {
    const onComplete = vi.fn();
    const hold = createHold(HOLD_MS, onComplete);
    hold.start(0);
    vi.advanceTimersByTime(HOLD_MS);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(hold.stop()).toBe(false);
  });

  it('a second press while already holding does not start a second timer', () => {
    const onComplete = vi.fn();
    const hold = createHold(HOLD_MS, onComplete);
    expect(hold.start(0)).toBe(true);
    vi.advanceTimersByTime(500);
    expect(hold.start(500)).toBe(false);
    vi.advanceTimersByTime(HOLD_MS * 3);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('can be held again after a completed hold', () => {
    const onComplete = vi.fn();
    const hold = createHold(HOLD_MS, onComplete);
    hold.start(0);
    vi.advanceTimersByTime(HOLD_MS);
    hold.start(5000);
    vi.advanceTimersByTime(HOLD_MS);
    expect(onComplete).toHaveBeenCalledTimes(2);
  });

  it('progress fills the ring from 0 to 1 over the hold, and is 0 when not holding', () => {
    const hold = createHold(1000, () => {});
    expect(hold.progress(123)).toBe(0);
    hold.start(1000);
    expect(hold.progress(1000)).toBe(0);
    expect(hold.progress(1250)).toBeCloseTo(0.25);
    expect(hold.progress(1999)).toBeCloseTo(0.999);
    expect(hold.progress(9999)).toBe(1);
    hold.stop();
    expect(hold.progress(1500)).toBe(0);
  });

  it('a small finger drift keeps the hold; sliding well off the button cancels it', () => {
    expect(slidOff(6, 3)).toBe(false);
    expect(slidOff(28, 28)).toBe(false); // ~39.6 px
    expect(slidOff(30, 30)).toBe(true); // ~42.4 px
  });
});
