/**
 * Picture matching: plan the questions for one session.
 *
 * - Level 1: two very different pictures. The other picture comes from
 *   another unit (a banana and a glass of milk).
 * - Level 2: three similar pictures, all from the same unit.
 * - The teacher can fix the number of pictures (2, 3 or 4) in the settings.
 * - Targets are random: each card once before repeats, never the same card
 *   twice in a row.
 * - Demo sessions (level 2): a scripted plan fixes targets AND card
 *   positions, so the Section 5 demonstration is repeatable.
 */
import type { CardData } from '../../../../services/childBundle';
import type { ActivityContext } from '../../activityTypes';
import { pickDistractors, pickTargets, shuffle } from '../../sessionPlanner';

export interface MatchingQuestion {
  target: CardData;
  /** In screen order, left to right. */
  choices: CardData[];
}

/** Pictures on screen: the teacher's number, or automatic (0) from the level. */
export function pictureCount(matchingChoices: number, level: number): number {
  if (matchingChoices >= 2) return Math.min(matchingChoices, 4);
  return level <= 1 ? 2 : 3;
}

const words = (c: CardData) => `${c.key} ${c.label}`.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** "orange" and "orange juice" share a word, so they are not very different. */
export function shareAWord(a: CardData, b: CardData): boolean {
  const inA = new Set(words(a));
  return words(b).some((w) => inA.has(w));
}

/** Level 1: other units first; the same unit only when there is nothing else. */
function pickDifferent(ctx: ActivityContext, target: CardData, n: number): CardData[] {
  const picked = pickDistractors(
    ctx.otherCards.filter((c) => !shareAWord(c, target)),
    target,
    n,
    ctx.random,
  );
  const rest = ctx.cards.filter((c) => !picked.some((x) => x.id === c.id));
  return [...picked, ...pickDistractors(rest, target, n - picked.length, ctx.random)];
}

export function planMatchingQuestions(ctx: ActivityContext): MatchingQuestion[] {
  const byKey = new Map(ctx.cards.map((c) => [c.key, c]));

  if (ctx.scriptedPlan && ctx.level > 1) {
    const scripted = ctx.scriptedPlan.flatMap((q) => {
      const target = byKey.get(q.targetKey);
      const choices = q.choiceKeys.map((k) => byKey.get(k)).filter((c): c is CardData => !!c);
      return target && choices.some((c) => c.id === target.id) ? [{ target, choices }] : [];
    });
    if (scripted.length > 0) return scripted;
  }

  const others = pictureCount(ctx.settings.matchingChoices, ctx.level) - 1;
  return pickTargets(ctx.cards, ctx.questionCount, ctx.random).map((target) => ({
    target,
    choices: shuffle(
      [target, ...(ctx.level <= 1 ? pickDifferent(ctx, target, others) : pickDistractors(ctx.cards, target, others, ctx.random))],
      ctx.random,
    ),
  }));
}
