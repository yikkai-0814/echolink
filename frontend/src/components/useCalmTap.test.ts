import { describe, expect, it } from 'vitest';
import { createTapGuard } from './useCalmTap';

describe('repeat-tap guard (300 ms)', () => {
  it('accepts the first tap immediately', () => {
    expect(createTapGuard()(1000)).toBe(true);
  });

  it('ignores repeat taps within 300 ms of the accepted tap', () => {
    const guard = createTapGuard();
    expect(guard(1000)).toBe(true);
    expect(guard(1100)).toBe(false);
    expect(guard(1299)).toBe(false);
  });

  it('accepts a tap 300 ms or more after the last accepted one', () => {
    const guard = createTapGuard();
    guard(1000);
    guard(1200); // ignored, does not extend the window
    expect(guard(1300)).toBe(true);
  });
});
