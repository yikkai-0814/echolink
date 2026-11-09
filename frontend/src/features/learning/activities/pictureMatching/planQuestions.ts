/**
 * Picture matching: plan the questions for one session.
 *
 * - Normal sessions: random targets (each card once before repeats, never the
 *   same card twice in a row) with 1–3 random distractors, depending on the
 *   child's "matching choices" setting (2, 3 or 4 cards on screen).
 * - Demo sessions: a scripted plan fixes targets AND card positions, so the
 *   Section 5 demonstration is repeatable.
 */
import type { CardData } from '../../../../services/childBundle';
import type { ActivityContext } from '../../activityTypes';
import { pickDistractors, pickTargets, shuffle } from '../../sessionPlanner';

export interface MatchingQuestion {
  target: CardData;
  /** In screen order, left to right. */
  choices: CardData[];
}

export function planMatchingQuestions(ctx: ActivityContext): MatchingQuestion[] {
  const byKey = new Map(ctx.cards.map((c) => [c.key, c]));

  if (ctx.scriptedPlan) {
    const scripted = ctx.scriptedPlan.flatMap((q) => {
      const target = byKey.get(q.targetKey);
      const choices = q.choiceKeys.map((k) => byKey.get(k)).filter((c): c is CardData => !!c);
      return target && choices.some((c) => c.id === target.id) ? [{ target, choices }] : [];
    });
    if (scripted.length > 0) return scripted;
  }

  const choicesPerQuestion = Math.max(2, Math.min(ctx.settings.matchingChoices, ctx.cards.length));
  return pickTargets(ctx.cards, ctx.questionCount, ctx.random).map((target) => ({
    target,
    choices: shuffle([target, ...pickDistractors(ctx.cards, target, choicesPerQuestion - 1, ctx.random)], ctx.random),
  }));
}
