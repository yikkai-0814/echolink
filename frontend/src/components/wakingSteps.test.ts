import { describe, expect, it } from 'vitest';
import { flowersOpen, showTryAgain, sunHeight } from './wakingSteps';

describe('Waking up picture', () => {
  it('opens the five flowers one by one within a minute', () => {
    expect([0, 8, 27, 28, 59, 300].map(flowersOpen)).toEqual([0, 1, 2, 3, 5, 5]);
  });
  it('raises the sun slowly, and never past the top', () => {
    expect(sunHeight(0, true)).toBe(0);
    expect(sunHeight(30, true)).toBe(0.5);
    expect(sunHeight(600, true)).toBe(1);
  });
  it('moves the sun only together with a flower when motion is off', () => {
    expect(sunHeight(9, false)).toBe(sunHeight(17, false));
    expect(sunHeight(60, false)).toBe(1);
  });
  it('offers "Try again" after a minute, and pauses it after a tap', () => {
    expect(showTryAgain(59, null)).toBe(false);
    expect(showTryAgain(60, null)).toBe(true);
    expect(showTryAgain(65, 62)).toBe(false);
    expect(showTryAgain(72, 62)).toBe(true);
  });
});
