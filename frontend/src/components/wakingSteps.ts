/**
 * How far the "Waking up" picture is after some seconds of waiting. The free
 * host usually needs under a minute, so the five flowers open within that time.
 */
export const FLOWER_OPENS_AT = [8, 18, 28, 40, 52];
export const SUN_UP_AFTER = 60;
/** From here the teacher sees "check the Wi-Fi" and "Try again". */
export const SLOW_AFTER = 60;
/** "Try again" goes away for this long after a tap, so the tap has an answer. */
export const TRY_AGAIN_PAUSE = 10;

export const flowersOpen = (seconds: number) => FLOWER_OPENS_AT.filter((at) => seconds >= at).length;

/** 0 (behind the hill) to 1 (up). Without motion it only changes when a flower opens. */
export const sunHeight = (seconds: number, motion: boolean) =>
  motion ? Math.min(1, seconds / SUN_UP_AFTER) : flowersOpen(seconds) / FLOWER_OPENS_AT.length;

export const showTryAgain = (seconds: number, triedAt: number | null) =>
  seconds >= SLOW_AFTER && (triedAt === null || seconds - triedAt >= TRY_AGAIN_PAUSE);
