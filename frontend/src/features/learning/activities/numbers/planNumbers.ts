/**
 * Numbers: plan the questions for one session.
 *
 * - Level 1, know the numbers 1 to 5: "Find 3" and three number cards.
 * - Level 2, count to 5: "How many apples are there?", one to five of the same
 *   picture, and three numbers in a row (2, 3, 4), always in counting order.
 * - Level 3, the numbers 6 to 10: first two like level 1, then three like level 2.
 * - Level 4, add with pictures, up to 5: 2 apples + 1 apple.
 * - Level 5, take away with pictures, from up to 5: some of the apples are
 *   crossed out. At least one is always left.
 *
 * In every session of five, always tapping the same place, the biggest or the
 * smallest number stays below 80%, so guessing never leads to the next level.
 */
import { THINGS_TO_COUNT, type ThingToCount } from '../../../../components/pictures';
import type { ActivityContext } from '../../activityTypes';
import { shuffle } from '../../sessionPlanner';

export const CHOICES = 3;

/** `a` + `b` or `a` - `b`. */
export interface Sum {
  op: '+' | '-';
  a: number;
  b: number;
}

export interface NumberQuestion {
  /** The right answer. */
  answer: number;
  /** In screen order, left to right. */
  choices: number[];
  /** The picture to count. "Find 3" questions: null. */
  thing: ThingToCount | null;
  /** Levels 4 and 5. */
  sum?: Sum;
}

type Random = () => number;
const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

/** Every number in a random order, again and again, never the same number twice in a row. */
function answers(count: number, numbers: number[], random: Random): number[] {
  const out: number[] = [];
  while (out.length < count) {
    const round = shuffle(numbers, random);
    if (round[0] === out[out.length - 1]) round.push(round.shift()!);
    out.push(...round);
  }
  return out.slice(0, count);
}

/** The answer in the given place, between two other numbers. */
function anyThree(answer: number, numbers: number[], place: number, random: Random): number[] {
  const choices = shuffle(numbers.filter((n) => n !== answer), random).slice(0, CHOICES - 1);
  choices.splice(place, 0, answer);
  return choices;
}

/** Three neighbours in counting order; every such row with the answer in it is equally likely. */
function neighbours(answer: number, lowest: number, highest: number, random: Random): number[] {
  const from = Math.max(lowest, answer - CHOICES + 1);
  const to = Math.min(answer, highest - CHOICES + 1);
  const start = from + Math.min(Math.floor(random() * (to - from + 1)), to - from);
  return range(start, start + CHOICES - 1);
}

/** Level 4: 1 + 1 to 4 + 1. Level 5: 2 - 1 to 5 - 4. */
export const SUMS: Record<Sum['op'], Sum[]> = {
  '+': range(1, 4).flatMap((a) => range(1, 5 - a).map((b) => ({ op: '+' as const, a, b }))),
  '-': range(2, 5).flatMap((a) => range(1, a - 1).map((b) => ({ op: '-' as const, a, b }))),
};
export const resultOf = ({ op, a, b }: Sum) => (op === '+' ? a + b : a - b);

/** Sums with every possible answer at least once and never the same answer twice in a row. */
function sums(op: Sum['op'], count: number, random: Random): Sum[] {
  const all = SUMS[op];
  const left = new Map<number, Sum[]>();
  for (const s of shuffle(all, random)) left.set(resultOf(s), [...(left.get(resultOf(s)) ?? []), s]);
  return answers(count, [...left.keys()], random).map((answer) => {
    const list = left.get(answer)!;
    const next = list.shift()!;
    list.push(next); // only repeats when all sums with this answer are used
    return next;
  });
}

/** Would one simple habit get 80% or more right? */
export function guessable(questions: NumberQuestion[]): boolean {
  const habits = [...range(0, CHOICES - 1).map((i) => (c: number[]) => c[i]), (c: number[]) => Math.max(...c), (c: number[]) => Math.min(...c)];
  return habits.some((pick) => questions.filter((q) => pick(q.choices) === q.answer).length / questions.length >= 0.8);
}

/** 1 + 1 is the only sum that makes 2, so it could come up twice. */
const repeatsSum = (qs: NumberQuestion[]) => new Set(qs.map((q) => q.sum && `${q.sum.a} ${q.sum.b}`)).size < Math.min(qs.length, SUMS['+'].length) && qs.some((q) => q.sum);

function plan(level: number, count: number, random: Random): NumberQuestion[] {
  const places = shuffle(range(0, count - 1).map((i) => i % CHOICES), random);
  const things = shuffle(THINGS_TO_COUNT, random);
  const thing = (i: number) => things[i % things.length];

  if (level >= 4) {
    return sums(level === 4 ? '+' : '-', count, random).map((sum, i) => {
      const answer = resultOf(sum);
      return { answer, choices: neighbours(answer, 1, 5, random), thing: thing(i), sum };
    });
  }
  const [low, high] = level === 3 ? [6, 10] : [1, 5];
  /** How many "Find 3" questions come first; the rest is counting. */
  const finds = level <= 1 ? count : level === 3 ? Math.floor(count * 0.4) : 0;
  return answers(count, range(low, high), random).map((answer, i) =>
    i < finds
      ? { answer, choices: anyThree(answer, range(low, high), places[i], random), thing: null }
      : { answer, choices: neighbours(answer, low, high, random), thing: thing(i) },
  );
}

export function planNumbers({ level, questionCount, random }: Pick<ActivityContext, 'level' | 'questionCount' | 'random'>): NumberQuestion[] {
  let questions = plan(level, questionCount, random);
  // Draw again if a habit could pass it or a sum comes twice (the limit is only a safety net).
  for (let i = 0; i < 100 && (guessable(questions) || repeatsSum(questions)); i++) questions = plan(level, questionCount, random);
  return questions;
}
