/**
 * Picture matching: plan the questions for one session.
 *
 * - Level 1: two very different pictures, one from this unit and one from
 *   another unit (a banana and a glass of milk). In 2 of every 5 questions,
 *   in random order, the child is asked for the other-unit picture, so always
 *   tapping the fruit does not work. The right picture is on the left and on
 *   the right about equally often, for the same reason.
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

/** Level 1: this part of the questions asks for the picture from another unit. */
export const OTHER_UNIT_SHARE = 2 / 5;

function planVeryDifferent(ctx: ActivityContext, pictures: number): MatchingQuestion[] {
  const { cards, otherCards, questionCount: total, random } = ctx;
  const askOther = shuffle(Array.from({ length: total }, (_, i) => i < Math.round(total * OTHER_UNIT_SHARE)), random);
  const places = shuffle(Array.from({ length: total }, (_, i) => i % pictures), random);
  const shown = new Set<string>(); // other-unit cards: all different while there are enough

  return pickTargets(cards, total, random).map((own, i) => {
    const usable = shuffle(otherCards.filter((c) => c.id !== own.id && !shareAWord(c, own)), random);
    const others = [...usable.filter((c) => !shown.has(c.id)), ...usable.filter((c) => shown.has(c.id))].slice(0, pictures - 1);
    others.forEach((c) => shown.add(c.id));
    // Always one card of this unit, whichever is asked for: the mix of pictures gives nothing away.
    // With no other unit to use, the rest comes from this unit too.
    const target = askOther[i] && others.length > 0 ? others[0] : own;
    const all = [own, ...others, ...pickDistractors(cards, own, pictures - 1 - others.length, random)];
    const choices = shuffle(all.filter((c) => c !== target), random);
    choices.splice(places[i], 0, target);
    return { target, choices };
  });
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

  const pictures = pictureCount(ctx.settings.matchingChoices, ctx.level);
  if (ctx.level <= 1) return planVeryDifferent(ctx, pictures);
  return pickTargets(ctx.cards, ctx.questionCount, ctx.random).map((target) => ({
    target,
    choices: shuffle([target, ...pickDistractors(ctx.cards, target, pictures - 1, ctx.random)], ctx.random),
  }));
}
