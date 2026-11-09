/**
 * Reusable helpers for planning a session. Pure functions with an injectable
 * random source, so the plans are testable and repeatable.
 */
import type { CardData } from '../../services/childBundle';

/** Fisher–Yates shuffle (returns a new array). */
export function shuffle<T>(items: T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Pick `count` target cards. Every card is used once before any repeats, and
 * the same card never comes twice in a row.
 */
export function pickTargets(cards: CardData[], count: number, random: () => number): CardData[] {
  if (cards.length === 0) return [];
  const targets: CardData[] = [];
  let pool: CardData[] = [];
  while (targets.length < count) {
    if (pool.length === 0) pool = shuffle(cards, random);
    const previous = targets[targets.length - 1];
    let next = pool.shift()!;
    if (previous && next.id === previous.id && cards.length > 1) {
      pool.push(next); // try it later instead
      next = pool.shift()!;
    }
    targets.push(next);
  }
  return targets;
}

/** Pick `n` distractor cards (never the target, no duplicates). */
export function pickDistractors(cards: CardData[], target: CardData, n: number, random: () => number): CardData[] {
  return shuffle(
    cards.filter((c) => c.id !== target.id),
    random,
  ).slice(0, Math.max(0, n));
}
